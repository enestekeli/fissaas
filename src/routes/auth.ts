import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db/prisma.js";
import { signAuthToken } from "../utils/tokens.js";
import { verifyPassword } from "../utils/password.js";
import { currentMonthBounds } from "../utils/dates.js";

export const authRouter = Router();

const accountantLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1)
});

const companyLoginSchema = z.object({
  client_code: z.string().min(1).optional(),
  username: z.string().min(1).optional(),
  password: z.string().min(1)
}).refine((value) => Boolean(value.client_code || value.username), {
  message: "Musteri kodu veya kullanici adi zorunludur."
});

authRouter.post("/accountant/login", async (req, res, next) => {
  try {
    const credentials = accountantLoginSchema.parse(req.body);
    const accountant = await prisma.accountant.findUnique({
      where: { email: credentials.email.toLowerCase() }
    });

    if (!accountant || !(await verifyPassword(credentials.password, accountant.passwordHash))) {
      return res.status(401).json({ message: "Email veya şifre hatalı." });
    }

    const token = signAuthToken({
      sub: accountant.id,
      role: "accountant",
      accountantId: accountant.id
    });

    return res.json({
      token,
      user: {
        id: accountant.id,
        name: accountant.name,
        email: accountant.email,
        total_monthly_quota: accountant.totalMonthlyQuota,
        used_quota: accountant.usedQuota
      }
    });
  } catch (error) {
    return next(error);
  }
});

authRouter.post("/company/login", async (req, res, next) => {
  try {
    const credentials = companyLoginSchema.parse(req.body);
    const username = (credentials.client_code ?? credentials.username ?? "").toUpperCase();
    const company = await prisma.company.findUnique({
      where: { clientCode: username }
    });

    if (
      !company ||
      !company.isActive ||
      !(await verifyPassword(credentials.password, company.passwordHash))
    ) {
      return res.status(401).json({ message: "Müşteri kodu veya şifre hatalı." });
    }

    const { start, end } = currentMonthBounds();

    const [usedQuota] = await Promise.all([
      prisma.receipt.count({
        where: {
          companyId: company.id,
          receiptDate: { gte: start, lt: end }
        }
      })
    ]);

    const token = signAuthToken({
      sub: company.id,
      role: "company",
      companyId: company.id,
      accountantId: company.accountantId
    });

    return res.json({
      token,
      user: {
        id: company.id,
        accountant_id: company.accountantId,
        company_name: company.companyName,
        vkn: company.vkn,
        client_code: company.clientCode,
        mobile_username: company.clientCode,
        allocated_quota: company.allocatedQuota,
        used_quota: usedQuota
      }
    });
  } catch (error) {
    return next(error);
  }
});
