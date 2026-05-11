import { Response, Router } from "express";
import { z } from "zod";
import { prisma } from "../db/prisma.js";
import {
  type AccountantRequest,
  requireAccountantAuth
} from "../middleware/requireAccountantAuth.js";
import { buildCsv } from "../utils/csv.js";
import { formatDateOnly, monthBoundsFromValue } from "../utils/dates.js";

export const exportRouter = Router();

exportRouter.use(requireAccountantAuth);

async function exportableReceipts(accountantId: string, companyId?: string, month?: string) {
  if (companyId) {
    z.string().uuid().parse(companyId);
  }
  const { start, end } = monthBoundsFromValue(month);

  return prisma.receipt.findMany({
    where: {
      status: { not: "rejected" },
      receiptDate: {
        gte: start,
        lt: end
      },
      company: {
        accountantId,
        ...(companyId ? { id: companyId } : {})
      }
    },
    include: {
      company: {
        select: {
          companyName: true,
          vkn: true
        }
      }
    },
    orderBy: [{ receiptDate: "asc" }, { receiptNo: "asc" }]
  });
}

function sendCsv(res: Response, filename: string, csv: string) {
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  return res.send(`\uFEFF${csv}`);
}

exportRouter.get("/excel", async (req, res, next) => {
  try {
    const { accountantId } = (req as AccountantRequest).auth;
    const receipts = await exportableReceipts(
      accountantId,
      req.query.company_id?.toString(),
      req.query.month?.toString()
    );
    const rows = [
      ["Tarih", "Sirket", "Fis No", "VKN", "Tutar", "KDV", "KDV Orani", "Kategori", "Hesap Kodu"],
      ...receipts.map((receipt) => [
        formatDateOnly(receipt.receiptDate),
        receipt.company.companyName,
        receipt.receiptNo,
        receipt.vendorVkn,
        Number(receipt.totalAmount).toFixed(2),
        Number(receipt.taxAmount).toFixed(2),
        Number(receipt.taxRate).toFixed(2),
        receipt.category,
        receipt.accountCode ?? ""
      ])
    ];

    return sendCsv(res, "standart-fisler.csv", buildCsv(rows));
  } catch (error) {
    return next(error);
  }
});

exportRouter.get("/luca", async (req, res, next) => {
  try {
    const { accountantId } = (req as AccountantRequest).auth;
    const receipts = await exportableReceipts(
      accountantId,
      req.query.company_id?.toString(),
      req.query.month?.toString()
    );
    const rows = [
      ["Tarih", "Evrak No", "VKN", "Matrah", "KDV", "Hesap Kodu", "Aciklama"],
      ...receipts.map((receipt) => {
        const total = Number(receipt.totalAmount);
        const tax = Number(receipt.taxAmount);

        return [
          formatDateOnly(receipt.receiptDate),
          receipt.receiptNo,
          receipt.vendorVkn,
          (total - tax).toFixed(2),
          tax.toFixed(2),
          receipt.accountCode ?? "",
          `${receipt.company.companyName} - ${receipt.category}`
        ];
      })
    ];

    return sendCsv(res, "luca-fis-aktarim.csv", buildCsv(rows));
  } catch (error) {
    return next(error);
  }
});
