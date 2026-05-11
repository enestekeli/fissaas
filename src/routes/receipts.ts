import fs from "node:fs";
import crypto from "node:crypto";
import path from "node:path";
import multer from "multer";
import { Router } from "express";
import { prisma } from "../db/prisma.js";
import {
  type CompanyRequest,
  requireCompanyAuth
} from "../middleware/requireCompanyAuth.js";
import { analyzeReceiptImage, OcrServiceError } from "../services/ocrClient.js";
import { processOcrReceipt, DuplicateReceiptError } from "../services/receiptProcessingService.js";

export const receiptsRouter = Router();

const uploadDir = path.join(process.cwd(), "uploads", "receipts");
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, uploadDir);
  },
  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const safeExtension = extension || ".jpg";
    callback(null, `${Date.now()}-${crypto.randomUUID()}${safeExtension}`);
  }
});

const upload = multer({
  storage,
  limits: {
    files: 20,
    fileSize: 10 * 1024 * 1024
  },
  fileFilter: (_req, file, callback) => {
    if (!file.mimetype.startsWith("image/")) {
      callback(new Error("Sadece gorsel dosyalar yuklenebilir."));
      return;
    }

    callback(null, true);
  }
});

function currentMonthBounds(now = new Date()) {
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));

  return { start, end };
}

function previousMonthBounds(now = new Date()) {
  const prevMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  const start = new Date(Date.UTC(prevMonth.getUTCFullYear(), prevMonth.getUTCMonth(), 1));
  const end = new Date(Date.UTC(prevMonth.getUTCFullYear(), prevMonth.getUTCMonth() + 1, 1));

  return { start, end };
}

function publicUrl(req: CompanyRequest, filename: string) {
  return `${req.protocol}://${req.get("host")}/uploads/receipts/${filename}`;
}

function fallbackReceiptNo() {
  return `OCR-PENDING-${Date.now()}-${Math.floor(Math.random() * 9000 + 1000)}`;
}

receiptsRouter.post(
  "/upload",
  requireCompanyAuth,
  upload.array("images", 20),
  async (req, res, next) => {
    const typedReq = req as CompanyRequest;
    const files = (req.files ?? []) as Express.Multer.File[];

    if (files.length === 0) {
      return res.status(400).json({ message: "En az bir fis gorseli yuklenmelidir." });
    }

    try {
      const processed: Array<{
        original_name: string;
        image_url: string;
        status: "approved" | "pending" | "rejected";
        receipt_id: string;
      }> = [];
      const pendingFailures: Array<{
        original_name: string;
        image_url: string;
        receipt_id: string;
        error_code: string;
        retryable: boolean;
        message: string;
      }> = [];

      for (const file of files) {
        const imageUrl = publicUrl(typedReq, file.filename);
        const traceId = crypto.randomUUID();
        try {
          const ocr = await analyzeReceiptImage({
            receipt_id: traceId,
            company_id: typedReq.auth.companyId,
            image_url: imageUrl,
            requested_at: new Date().toISOString(),
            trace_id: traceId
          });
          const result = await processOcrReceipt({
            companyId: typedReq.auth.companyId,
            imageUrl,
            ocrData: ocr
          });

          processed.push({
            original_name: file.originalname,
            image_url: imageUrl,
            status: result.status as "approved" | "pending" | "rejected",
            receipt_id: result.receipt.id
          });
        } catch (error) {
          if (error instanceof DuplicateReceiptError) {
            return res.status(409).json({
              message: "Bu fis daha once yuklenmis.",
              duplicate: {
                original_name: file.originalname,
                image_url: imageUrl
              }
            });
          }

          const ocrError =
            error instanceof OcrServiceError
              ? error
              : new OcrServiceError({
                  code: "OCR_UNKNOWN_ERROR",
                  message: error instanceof Error ? error.message : "OCR islemi tamamlanamadi.",
                  retryable: true
                });

          const pendingReceipt = await prisma.$transaction(async (tx) => {
            const company = await tx.company.findUnique({
              where: { id: typedReq.auth.companyId },
              select: { id: true, vkn: true, accountantId: true }
            });

            if (!company) {
              throw new Error("Sirket bulunamadi.");
            }

            const receipt = await tx.receipt.create({
              data: {
                companyId: company.id,
                imageUrl,
                receiptDate: new Date(),
                receiptNo: fallbackReceiptNo(),
                vendorVkn: company.vkn,
                totalAmount: 0,
                taxAmount: 0,
                taxRate: 0,
                category: `OCR_RETRY:${ocrError.code}`,
                accountCode: null,
                confidenceScore: null,
                status: "pending"
              }
            });

            await tx.company.update({
              where: { id: company.id },
              data: { usedQuota: { increment: 1 } }
            });
            await tx.accountant.update({
              where: { id: company.accountantId },
              data: { usedQuota: { increment: 1 } }
            });

            return receipt;
          });

          pendingFailures.push({
            original_name: file.originalname,
            image_url: imageUrl,
            receipt_id: pendingReceipt.id,
            error_code: ocrError.code,
            retryable: ocrError.retryable,
            message: ocrError.message
          });
        }
      }

      return res.status(201).json({
        message: "Fis yukleme islemi tamamlandi.",
        company_id: typedReq.auth.companyId,
        processed,
        pending_failures: pendingFailures
      });
    } catch (error) {
      return next(error);
    }
  }
);

receiptsRouter.get("/summary", requireCompanyAuth, async (req, res, next) => {
  try {
    const { companyId } = (req as CompanyRequest).auth;
    const { start, end } = currentMonthBounds();
    const { start: prevStart, end: prevEnd } = previousMonthBounds();

    const whereThisMonth = {
      companyId,
      receiptDate: { gte: start, lt: end }
    };

    const wherePrevMonth = {
      companyId,
      receiptDate: { gte: prevStart, lt: prevEnd }
    };

    const [count, totals, prevCount, recentReceipts, categoryBreakdown, company] =
      await Promise.all([
        prisma.receipt.count({ where: whereThisMonth }),
        prisma.receipt.aggregate({
          where: whereThisMonth,
          _sum: { totalAmount: true, taxAmount: true }
        }),
        prisma.receipt.count({ where: wherePrevMonth }),
        prisma.receipt.findMany({
          where: whereThisMonth,
          orderBy: { receiptDate: "desc" },
          take: 10,
          select: {
            id: true,
            category: true,
            vendorVkn: true,
            receiptDate: true,
            receiptNo: true,
            totalAmount: true,
            taxAmount: true,
            status: true
          }
        }),
        prisma.receipt.groupBy({
          by: ["category"],
          where: whereThisMonth,
          _sum: { totalAmount: true, taxAmount: true },
          _count: { id: true }
        }),
        prisma.company.findUnique({
          where: { id: companyId },
          select: { allocatedQuota: true }
        })
      ]);

    const totalExpense = Number(totals._sum.totalAmount ?? 0);
    const allocatedQuota = company?.allocatedQuota ?? 0;
    const budgetPercent =
      allocatedQuota > 0 ? Math.round((count / allocatedQuota) * 100) : 0;

    const categoryTotals = categoryBreakdown
      .map((c) => ({
        category: c.category,
        total: Number(c._sum.totalAmount ?? 0),
        tax: Number(c._sum.taxAmount ?? 0),
        count: c._count.id,
        percent:
          totalExpense > 0
            ? Math.round((Number(c._sum.totalAmount ?? 0) / totalExpense) * 100)
            : 0
      }))
      .sort((a, b) => b.total - a.total);

    return res.json({
      receipt_count: count,
      total_expense: totalExpense,
      total_tax: Number(totals._sum.taxAmount ?? 0),
      previous_month_count: prevCount,
      budget: {
        allocated: allocatedQuota,
        used: count,
        remaining: Math.max(allocatedQuota - count, 0),
        percent: budgetPercent
      },
      recent_receipts: recentReceipts.map((r) => ({
        id: r.id,
        category: r.category,
        vendor_vkn: r.vendorVkn,
        receipt_date: r.receiptDate,
        receipt_no: r.receiptNo,
        total_amount: Number(r.totalAmount),
        tax_amount: Number(r.taxAmount),
        status: r.status
      })),
      category_breakdown: categoryTotals
    });
  } catch (error) {
    return next(error);
  }
});
