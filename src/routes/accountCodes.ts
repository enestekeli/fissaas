import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db/prisma.js";
import {
  type AccountantRequest,
  requireAccountantAuth
} from "../middleware/requireAccountantAuth.js";

export const accountCodesRouter = Router();

accountCodesRouter.use(requireAccountantAuth);

const companyQuerySchema = z.object({
  company_id: z.string().uuid()
});

const accountCodeUpsertSchema = z.object({
  category_name: z.string().trim().min(1),
  account_code: z.string().trim().min(1)
});

accountCodesRouter.get("/", async (req, res, next) => {
  try {
    const { accountantId } = (req as unknown as AccountantRequest).auth;
    const query = companyQuerySchema.parse(req.query);
    const company = await prisma.company.findFirst({
      where: {
        id: query.company_id,
        accountantId
      },
      select: { id: true }
    });

    if (!company) {
      return res.status(404).json({ message: "Sirket bulunamadi." });
    }

    const [codes, receiptCategories] = await Promise.all([
      prisma.accountCode.findMany({
        where: { companyId: query.company_id },
        orderBy: { categoryName: "asc" }
      }),
      prisma.receipt.findMany({
        where: { companyId: query.company_id },
        distinct: ["category"],
        select: { category: true }
      })
    ]);
    const mappedCategories = new Set(codes.map((code) => code.categoryName));

    return res.json({
      account_codes: codes.map((code) => ({
        id: code.id,
        company_id: code.companyId,
        category_name: code.categoryName,
        account_code: code.accountCode
      })),
      unmatched_categories: receiptCategories
        .map((receipt) => receipt.category)
        .filter((category) => !mappedCategories.has(category))
        .sort((a, b) => a.localeCompare(b, "tr"))
    });
  } catch (error) {
    return next(error);
  }
});

accountCodesRouter.put("/", async (req, res, next) => {
  try {
    const { accountantId } = (req as unknown as AccountantRequest).auth;
    const query = companyQuerySchema.parse(req.query);
    const input = accountCodeUpsertSchema.parse(req.body);
    const company = await prisma.company.findFirst({
      where: {
        id: query.company_id,
        accountantId
      },
      select: { id: true }
    });

    if (!company) {
      return res.status(404).json({ message: "Sirket bulunamadi." });
    }

    const code = await prisma.accountCode.upsert({
      where: {
        companyId_categoryName: {
          companyId: query.company_id,
          categoryName: input.category_name
        }
      },
      create: {
        companyId: query.company_id,
        categoryName: input.category_name,
        accountCode: input.account_code
      },
      update: {
        accountCode: input.account_code
      }
    });

    return res.json({
      account_code: {
        id: code.id,
        company_id: code.companyId,
        category_name: code.categoryName,
        account_code: code.accountCode
      }
    });
  } catch (error) {
    return next(error);
  }
});
