import { z } from "zod";
import { prisma } from "../db/prisma.js";

const ocrReceiptSchema = z.object({
  receipt_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  receipt_no: z.string().trim().min(1),
  vendor_vkn: z.string().trim().regex(/^\d{10,11}$/),
  total_amount: z.number().nonnegative(),
  tax_amount: z.number().nonnegative(),
  tax_rate: z.number().nonnegative(),
  category: z.string().trim().min(1),
  confidence_score: z.number().min(0).max(100)
});

export type OcrReceiptPayload = z.infer<typeof ocrReceiptSchema>;

export interface ProcessOcrReceiptInput {
  companyId: string;
  imageUrl?: string;
  ocrData: OcrReceiptPayload;
}

export class DuplicateReceiptError extends Error {
  code = "DUPLICATE_RECEIPT";

  constructor() {
    super("Hata: Bu fis daha once sisteme yuklenmistir");
  }
}

export class CompanyNotFoundError extends Error {
  code = "COMPANY_NOT_FOUND";

  constructor() {
    super("Sirket bulunamadi.");
  }
}

function normalizeReceiptDate(receiptDate: string) {
  return new Date(`${receiptDate}T00:00:00.000Z`);
}

export async function processOcrReceipt(input: ProcessOcrReceiptInput) {
  const ocrData = ocrReceiptSchema.parse(input.ocrData);
  const receiptDate = normalizeReceiptDate(ocrData.receipt_date);

  return prisma.$transaction(async (tx) => {
    const company = await tx.company.findUnique({
      where: { id: input.companyId },
      select: {
        id: true,
        accountantId: true
      }
    });

    if (!company) {
      throw new CompanyNotFoundError();
    }

    const duplicateReceipt = await tx.receipt.findFirst({
      where: {
        companyId: input.companyId,
        vendorVkn: ocrData.vendor_vkn,
        receiptNo: ocrData.receipt_no,
        receiptDate
      },
      select: { id: true }
    });

    if (duplicateReceipt) {
      throw new DuplicateReceiptError();
    }

    const accountCode = await tx.accountCode.findUnique({
      where: {
        companyId_categoryName: {
          companyId: input.companyId,
          categoryName: ocrData.category
        }
      },
      select: { accountCode: true }
    });

    const status = ocrData.confidence_score >= 90 ? "approved" : "pending";

    const receipt = await tx.receipt.create({
      data: {
        companyId: input.companyId,
        imageUrl: input.imageUrl,
        receiptDate,
        receiptNo: ocrData.receipt_no,
        vendorVkn: ocrData.vendor_vkn,
        totalAmount: ocrData.total_amount,
        taxAmount: ocrData.tax_amount,
        taxRate: ocrData.tax_rate,
        category: ocrData.category,
        accountCode: accountCode?.accountCode ?? null,
        confidenceScore: ocrData.confidence_score,
        status
      }
    });

    await tx.company.update({
      where: { id: input.companyId },
      data: {
        usedQuota: { increment: 1 }
      }
    });

    await tx.accountant.update({
      where: { id: company.accountantId },
      data: {
        usedQuota: { increment: 1 }
      }
    });

    return {
      receipt,
      account_code: accountCode?.accountCode ?? null,
      status
    };
  });
}
