import fs from "node:fs";
import crypto from "node:crypto";
import path from "node:path";
import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import { prisma } from "../db/prisma.js";
import {
  type AccountantRequest,
  requireAccountantAuth
} from "../middleware/requireAccountantAuth.js";
import { monthBoundsFromValue } from "../utils/dates.js";

export const accountantReceiptsRouter = Router();

accountantReceiptsRouter.use(requireAccountantAuth);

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

const accountantUploadSchema = z.object({
  company_id: z.string().uuid()
});

const receiptUpdateSchema = z.object({
  receipt_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  receipt_no: z.string().trim().min(1),
  vendor_vkn: z.string().trim().regex(/^\d{10,11}$/),
  total_amount: z.number().nonnegative(),
  tax_amount: z.number().nonnegative(),
  tax_rate: z.number().nonnegative(),
  category: z.string().trim().min(1),
  account_code: z.string().trim().nullable().optional(),
  persist_account_code: z.boolean().optional()
});

const receiptListQuerySchema = z.object({
  company_id: z.string().uuid(),
  status: z.enum(["pending", "approved", "rejected"]).optional(),
  missing_account_code: z.coerce.boolean().optional(),
  missing_kdv: z.coerce.boolean().optional(),
  low_confidence: z.coerce.boolean().optional(),
  image_deleted: z.coerce.boolean().optional(),
  month: z.string().regex(/^\d{4}-\d{2}$/).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25)
});

const bulkApproveSchema = z.object({
  receipt_ids: z.array(z.string().uuid()).min(1)
});

function toReceiptRow(receipt: {
  id: string;
  imageUrl: string | null;
  createdAt: Date;
  receiptDate: Date;
  receiptNo: string;
  vendorVkn: string;
  totalAmount: unknown;
  taxAmount: unknown;
  taxRate: unknown;
  category: string;
  accountCode: string | null;
  confidenceScore: unknown;
  status: string;
}) {
  return {
    id: receipt.id,
    image_url: receipt.imageUrl,
    created_at: receipt.createdAt.toISOString(),
    receipt_date: receipt.receiptDate.toISOString().slice(0, 10),
    receipt_no: receipt.receiptNo,
    vendor_vkn: receipt.vendorVkn,
    total_amount: Number(receipt.totalAmount),
    tax_amount: Number(receipt.taxAmount),
    tax_rate: Number(receipt.taxRate),
    category: receipt.category,
    account_code: receipt.accountCode,
    confidence_score: receipt.confidenceScore === null ? null : Number(receipt.confidenceScore),
    status: receipt.status
  };
}

function publicUrl(req: AccountantRequest, filename: string) {
  return `${req.protocol}://${req.get("host")}/uploads/receipts/${filename}`;
}

function randomReceiptNo() {
  return `UPL-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.floor(
    Math.random() * 900000 + 100000
  )}`;
}

accountantReceiptsRouter.post("/upload", upload.array("images", 20), async (req, res, next) => {
  try {
    const typedReq = req as unknown as AccountantRequest;
    const files = (typedReq.files ?? []) as Express.Multer.File[];

    if (files.length === 0) {
      return res.status(400).json({ message: "En az bir fis gorseli yuklenmelidir." });
    }

    const input = accountantUploadSchema.parse(typedReq.body);

    const company = await prisma.company.findFirst({
      where: {
        id: input.company_id,
        accountantId: typedReq.auth.accountantId
      },
      select: {
        id: true,
        vkn: true
      }
    });

    if (!company) {
      return res.status(404).json({ message: "Sirket bulunamadi." });
    }

    const now = new Date();
    const createdRows = await prisma.$transaction(async (tx) => {
      const rows = await Promise.all(
        files.map((file, index) =>
          tx.receipt.create({
            data: {
              companyId: company.id,
              imageUrl: publicUrl(typedReq, file.filename),
              receiptDate: now,
              receiptNo: `${randomReceiptNo()}-${index + 1}`,
              vendorVkn: company.vkn,
              totalAmount: 0,
              taxAmount: 0,
              taxRate: 0,
              category: "Bilinmeyen",
              accountCode: null,
              confidenceScore: null,
              status: "pending"
            }
          })
        )
      );

      await tx.company.update({
        where: { id: company.id },
        data: { usedQuota: { increment: rows.length } }
      });

      await tx.accountant.update({
        where: { id: typedReq.auth.accountantId },
        data: { usedQuota: { increment: rows.length } }
      });

      return rows;
    });

    return res.status(201).json({
      message: "Fisler basariyla yuklendi.",
      company_id: company.id,
      uploaded_count: createdRows.length,
      receipts: createdRows.map(toReceiptRow)
    });
  } catch (error) {
    return next(error);
  }
});

accountantReceiptsRouter.get("/", async (req, res, next) => {
  try {
    const { accountantId } = (req as unknown as AccountantRequest).auth;
    const query = receiptListQuerySchema.parse(req.query);
    const { start, end } = monthBoundsFromValue(query.month);

    const company = await prisma.company.findFirst({
      where: {
        id: query.company_id,
        accountantId
      },
      select: { id: true, companyName: true }
    });

    if (!company) {
      return res.status(404).json({ message: "Sirket bulunamadi." });
    }

    const andConditions: Array<Record<string, unknown>> = [
      { companyId: query.company_id },
      {
        receiptDate: {
          gte: start,
          lt: end
        }
      }
    ];

    if (query.status) {
      andConditions.push({ status: query.status });
    }

    if (query.image_deleted) {
      andConditions.push({ imageUrl: null });
    }

    if (query.low_confidence) {
      andConditions.push({
        OR: [{ confidenceScore: { lt: 90 } }, { confidenceScore: null }]
      });
      andConditions.push({ taxAmount: { gt: 0 } });
      andConditions.push({ taxRate: { gt: 0 } });
    }

    if (query.missing_kdv || query.missing_account_code) {
      andConditions.push({
        OR: [{ taxAmount: { lte: 0 } }, { taxRate: { lte: 0 } }]
      });
    }

    const where = { AND: andConditions };
    const [receipts, total] = await Promise.all([
      prisma.receipt.findMany({
        where,
        orderBy: [{ receiptDate: "desc" }, { createdAt: "desc" }],
        skip: (query.page - 1) * query.limit,
        take: query.limit
      }),
      prisma.receipt.count({ where })
    ]);

    return res.json({
      company: {
        id: company.id,
        company_name: company.companyName
      },
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        total_pages: Math.max(Math.ceil(total / query.limit), 1)
      },
      receipts: receipts.map(toReceiptRow)
    });
  } catch (error) {
    return next(error);
  }
});

accountantReceiptsRouter.get("/kdv-summary", async (req, res, next) => {
  try {
    const { accountantId } = (req as unknown as AccountantRequest).auth;
    const query = z.object({
      company_id: z.string().uuid(),
      month: z.string().regex(/^\d{4}-\d{2}$/).optional()
    }).parse(req.query);
    const { start, end } = monthBoundsFromValue(query.month);

    const company = await prisma.company.findFirst({
      where: { id: query.company_id, accountantId },
      select: { id: true, companyName: true }
    });

    if (!company) {
      return res.status(404).json({ message: "Sirket bulunamadi." });
    }

    const groups = await prisma.receipt.groupBy({
      by: ["taxRate"],
      where: {
        companyId: query.company_id,
        receiptDate: { gte: start, lt: end },
        status: { not: "rejected" }
      },
      _sum: { totalAmount: true, taxAmount: true },
      _count: { id: true },
      orderBy: { taxRate: "asc" }
    });

    const summary = groups.map((g) => ({
      tax_rate: Number(g.taxRate),
      receipt_count: g._count.id,
      total_amount: Number(g._sum.totalAmount ?? 0),
      tax_amount: Number(g._sum.taxAmount ?? 0),
      matrah: Number(g._sum.totalAmount ?? 0) - Number(g._sum.taxAmount ?? 0)
    }));

    const grand_total = {
      receipt_count: summary.reduce((a, s) => a + s.receipt_count, 0),
      total_amount: summary.reduce((a, s) => a + s.total_amount, 0),
      tax_amount: summary.reduce((a, s) => a + s.tax_amount, 0),
      matrah: summary.reduce((a, s) => a + s.matrah, 0)
    };

    return res.json({
      month: query.month ?? new Date().toISOString().slice(0, 7),
      company: { id: company.id, company_name: company.companyName },
      groups: summary,
      grand_total
    });
  } catch (error) {
    return next(error);
  }
});

accountantReceiptsRouter.get("/overview", async (req, res, next) => {
  try {
    const { accountantId } = (req as unknown as AccountantRequest).auth;
    const query = z.object({
      company_id: z.string().uuid(),
      month: z.string().regex(/^\d{4}-\d{2}$/).optional()
    }).parse(req.query);

    const company = await prisma.company.findFirst({
      where: { id: query.company_id, accountantId },
      select: { id: true }
    });

    if (!company) {
      return res.status(404).json({ message: "Sirket bulunamadi." });
    }

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const { start: monthStart, end: monthEnd } = monthBoundsFromValue(query.month);

    const [
      todayReceiptCount,
      todaySelectedCompanyReceiptCount,
      todayActiveCompanyGroups,
      monthReceiptCount,
      monthSelectedCompanyReceiptCount,
      monthActiveCompanyGroups
    ] = await Promise.all([
      prisma.receipt.count({
        where: {
          company: { accountantId },
          createdAt: { gte: todayStart, lt: todayEnd }
        }
      }),
      prisma.receipt.count({
        where: {
          companyId: query.company_id,
          createdAt: { gte: todayStart, lt: todayEnd }
        }
      }),
      prisma.receipt.groupBy({
        by: ["companyId"],
        where: {
          company: { accountantId },
          createdAt: { gte: todayStart, lt: todayEnd }
        }
      }),
      prisma.receipt.count({
        where: {
          company: { accountantId },
          createdAt: { gte: monthStart, lt: monthEnd }
        }
      }),
      prisma.receipt.count({
        where: {
          companyId: query.company_id,
          createdAt: { gte: monthStart, lt: monthEnd }
        }
      }),
      prisma.receipt.groupBy({
        by: ["companyId"],
        where: {
          company: { accountantId },
          createdAt: { gte: monthStart, lt: monthEnd }
        }
      })
    ]);

    return res.json({
      today: {
        active_company_count: todayActiveCompanyGroups.length,
        receipt_count: todayReceiptCount,
        selected_company_receipt_count: todaySelectedCompanyReceiptCount
      },
      month: {
        value: query.month ?? now.toISOString().slice(0, 7),
        active_company_count: monthActiveCompanyGroups.length,
        receipt_count: monthReceiptCount,
        selected_company_receipt_count: monthSelectedCompanyReceiptCount
      }
    });
  } catch (error) {
    return next(error);
  }
});

accountantReceiptsRouter.post("/bulk-approve", async (req, res, next) => {
  try {
    const { accountantId } = (req as unknown as AccountantRequest).auth;
    const input = bulkApproveSchema.parse(req.body);
    const eligibleReceipts = await prisma.receipt.findMany({
      where: {
        id: { in: input.receipt_ids },
        status: { not: "rejected" },
        accountCode: { not: null },
        company: { accountantId }
      },
      select: { id: true }
    });
    const eligibleIds = eligibleReceipts.map((receipt) => receipt.id);

    if (eligibleIds.length > 0) {
      await prisma.receipt.updateMany({
        where: { id: { in: eligibleIds } },
        data: { status: "approved" }
      });
    }

    return res.json({
      approved_count: eligibleIds.length,
      skipped_count: input.receipt_ids.length - eligibleIds.length,
      approved_receipt_ids: eligibleIds
    });
  } catch (error) {
    return next(error);
  }
});

accountantReceiptsRouter.patch("/:receiptId", async (req, res, next) => {
  try {
    const { accountantId } = (req as unknown as AccountantRequest).auth;
    const receiptId = z.string().uuid().parse(req.params.receiptId);
    const input = receiptUpdateSchema.parse(req.body);

    const existing = await prisma.receipt.findFirst({
      where: {
        id: receiptId,
        company: { accountantId }
      },
      select: { id: true, companyId: true }
    });

    if (!existing) {
      return res.status(404).json({ message: "Fis bulunamadi." });
    }

    const receipt = await prisma.receipt.update({
      where: { id: receiptId },
      data: {
        receiptDate: new Date(`${input.receipt_date}T00:00:00.000Z`),
        receiptNo: input.receipt_no,
        vendorVkn: input.vendor_vkn,
        totalAmount: input.total_amount,
        taxAmount: input.tax_amount,
        taxRate: input.tax_rate,
        category: input.category,
        accountCode: input.account_code || null
      }
    });

    if (input.persist_account_code && input.account_code) {
      await prisma.accountCode.upsert({
        where: {
          companyId_categoryName: {
            companyId: existing.companyId,
            categoryName: input.category
          }
        },
        create: {
          companyId: existing.companyId,
          categoryName: input.category,
          accountCode: input.account_code
        },
        update: {
          accountCode: input.account_code
        }
      });
    }

    return res.json({ receipt: toReceiptRow(receipt) });
  } catch (error) {
    return next(error);
  }
});

accountantReceiptsRouter.patch("/:receiptId/approve", async (req, res, next) => {
  try {
    const { accountantId } = (req as unknown as AccountantRequest).auth;
    const receiptId = z.string().uuid().parse(req.params.receiptId);
    const input = receiptUpdateSchema.parse(req.body);

    const existing = await prisma.receipt.findFirst({
      where: {
        id: receiptId,
        company: { accountantId }
      },
      select: { id: true, companyId: true }
    });

    if (!existing) {
      return res.status(404).json({ message: "Fis bulunamadi." });
    }

    const receipt = await prisma.receipt.update({
      where: { id: receiptId },
      data: {
        receiptDate: new Date(`${input.receipt_date}T00:00:00.000Z`),
        receiptNo: input.receipt_no,
        vendorVkn: input.vendor_vkn,
        totalAmount: input.total_amount,
        taxAmount: input.tax_amount,
        taxRate: input.tax_rate,
        category: input.category,
        accountCode: input.account_code || null,
        status: "approved"
      }
    });

    if (input.persist_account_code && input.account_code) {
      await prisma.accountCode.upsert({
        where: {
          companyId_categoryName: {
            companyId: existing.companyId,
            categoryName: input.category
          }
        },
        create: {
          companyId: existing.companyId,
          categoryName: input.category,
          accountCode: input.account_code
        },
        update: {
          accountCode: input.account_code
        }
      });
    }

    return res.json({ receipt: toReceiptRow(receipt) });
  } catch (error) {
    return next(error);
  }
});

accountantReceiptsRouter.patch("/:receiptId/reject", async (req, res, next) => {
  try {
    const { accountantId } = (req as unknown as AccountantRequest).auth;
    const receiptId = z.string().uuid().parse(req.params.receiptId);
    const existing = await prisma.receipt.findFirst({
      where: {
        id: receiptId,
        company: { accountantId }
      },
      select: { id: true }
    });

    if (!existing) {
      return res.status(404).json({ message: "Fis bulunamadi." });
    }

    const receipt = await prisma.receipt.update({
      where: { id: receiptId },
      data: { status: "rejected" }
    });

    return res.json({ receipt: toReceiptRow(receipt) });
  } catch (error) {
    return next(error);
  }
});
