import bcrypt from "bcryptjs";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db/prisma.js";
import {
  type AccountantRequest,
  requireAccountantAuth
} from "../middleware/requireAccountantAuth.js";
import {
  type CompanyRequest,
  requireCompanyAuth
} from "../middleware/requireCompanyAuth.js";
import { verifyPassword } from "../utils/password.js";
import { currentMonthBounds } from "../utils/dates.js";
import { generateClientCode, generateTemporaryPassword } from "../utils/credentials.js";

export const companiesRouter = Router();

companiesRouter.get("/me", requireCompanyAuth, async (req, res, next) => {
  try {
    const { companyId } = (req as CompanyRequest).auth;
    const { start, end } = currentMonthBounds();

    const [company, usedQuota] = await Promise.all([
      prisma.company.findUnique({
        where: { id: companyId },
        select: {
          id: true,
          companyName: true,
          vkn: true,
          clientCode: true,
          allocatedQuota: true,
          isActive: true,
          accountant: {
            select: { name: true, email: true }
          }
        }
      }),
      prisma.receipt.count({
        where: {
          companyId,
          receiptDate: { gte: start, lt: end }
        }
      })
    ]);

    if (!company) {
      return res.status(404).json({ message: "Sirket bulunamadi." });
    }

    return res.json({
      company: {
        id: company.id,
        company_name: company.companyName,
        vkn: company.vkn,
        client_code: company.clientCode,
        allocated_quota: company.allocatedQuota,
        used_quota: usedQuota,
        is_active: company.isActive
      },
      accountant: {
        name: company.accountant.name,
        email: company.accountant.email
      }
    });
  } catch (error) {
    return next(error);
  }
});

const changePasswordSchema = z.object({
  current_password: z.string().min(1),
  new_password: z.string().min(8).max(64)
});

companiesRouter.patch("/me/password", requireCompanyAuth, async (req, res, next) => {
  try {
    const { companyId } = (req as CompanyRequest).auth;
    const { current_password, new_password } = changePasswordSchema.parse(req.body);

    const company = await prisma.company.findUnique({
      where: { id: companyId },
      select: { passwordHash: true }
    });

    if (!company) {
      return res.status(404).json({ message: "Sirket bulunamadi." });
    }

    const valid = await verifyPassword(current_password, company.passwordHash);
    if (!valid) {
      return res.status(401).json({ message: "Mevcut sifre hatali." });
    }

    const passwordHash = await bcrypt.hash(new_password, 10);
    await prisma.company.update({
      where: { id: companyId },
      data: { passwordHash }
    });

    return res.json({ message: "Sifre basariyla guncellendi." });
  } catch (error) {
    return next(error);
  }
});

companiesRouter.use(requireAccountantAuth);

const createCompanySchema = z.object({
  company_name: z.string().trim().min(2),
  vkn: z.string().trim().regex(/^\d{10,11}$/),
  allocated_quota: z.number().int().positive(),
  mobile_username: z
    .string()
    .trim()
    .min(4)
    .max(20)
    .regex(/^[a-zA-Z0-9_-]+$/)
    .optional(),
  mobile_password: z
    .string()
    .trim()
    .min(8)
    .max(64)
    .optional()
});

function monthBounds(now = new Date()) {
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));

  return { start, end };
}

async function buildCompanyRows(accountantId: string) {
  const { start, end } = monthBounds();
  const companies = await prisma.company.findMany({
    where: { accountantId },
    orderBy: { companyName: "asc" },
    include: {
      receipts: {
        where: {
          createdAt: {
            gte: start,
            lt: end
          }
        },
        orderBy: { createdAt: "desc" },
        select: {
          createdAt: true,
          status: true,
          accountCode: true
        }
      },
      _count: {
        select: {
          receipts: {
            where: {
              createdAt: {
                gte: start,
                lt: end
              }
            }
          }
        }
      }
    }
  });

  return companies.map((company) => {
    const usedQuota = company._count.receipts;
    const receiptRows = company.receipts ?? [];
    const pendingReceiptCount = receiptRows.filter(
      (receipt) => receipt.status === "pending" || !receipt.accountCode
    ).length;
    const lastUploadedAt = receiptRows[0]?.createdAt?.toISOString() ?? null;

    return {
      id: company.id,
      company_name: company.companyName,
      vkn: company.vkn,
      client_code: company.clientCode,
      mobile_username: company.clientCode,
      allocated_quota: company.allocatedQuota,
      used_quota: usedQuota,
      remaining_quota: Math.max(company.allocatedQuota - usedQuota, 0),
      pending_receipt_count: pendingReceiptCount,
      last_uploaded_at: lastUploadedAt,
      is_active: company.isActive
    };
  });
}

async function generateUniqueClientCode() {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const clientCode = generateClientCode();
    const existing = await prisma.company.findUnique({
      where: { clientCode },
      select: { id: true }
    });

    if (!existing) {
      return clientCode;
    }
  }

  throw new Error("Benzersiz musteri kodu uretilemedi.");
}

function normalizeMobileUsername(value?: string) {
  return value?.trim().toUpperCase();
}

companiesRouter.get("/", async (req, res, next) => {
  try {
    const { accountantId } = (req as AccountantRequest).auth;
    const companies = await buildCompanyRows(accountantId);

    return res.json({ companies });
  } catch (error) {
    return next(error);
  }
});

companiesRouter.post("/", async (req, res, next) => {
  try {
    const { accountantId } = (req as AccountantRequest).auth;
    const input = createCompanySchema.parse(req.body);
    const accountant = await prisma.accountant.findUnique({
      where: { id: accountantId },
      select: { totalMonthlyQuota: true }
    });

    if (!accountant) {
      return res.status(404).json({ message: "Mali musavir bulunamadi." });
    }

    const allocated = await prisma.company.aggregate({
      where: { accountantId },
      _sum: { allocatedQuota: true }
    });
    const allocatedTotal = allocated._sum.allocatedQuota ?? 0;

    if (allocatedTotal + input.allocated_quota > accountant.totalMonthlyQuota) {
      return res.status(400).json({
        message: "Ayrilan kota, mali musavirin toplam aylik kotasini asamaz."
      });
    }

    const existingVkn = await prisma.company.findUnique({
      where: {
        accountantId_vkn: {
          accountantId,
          vkn: input.vkn
        }
      },
      select: { id: true }
    });

    if (existingVkn) {
      return res.status(409).json({ message: "Bu VKN zaten kayitli." });
    }

    const requestedUsername = normalizeMobileUsername(input.mobile_username);
    const clientCode = requestedUsername ?? (await generateUniqueClientCode());
    if (requestedUsername) {
      const existingUsername = await prisma.company.findUnique({
        where: { clientCode: requestedUsername },
        select: { id: true }
      });

      if (existingUsername) {
        return res.status(409).json({ message: "Bu mobil kullanici adi zaten kullanimda." });
      }
    }
    const plainPassword = input.mobile_password?.trim() || generateTemporaryPassword();
    const passwordHash = await bcrypt.hash(plainPassword, 10);

    const company = await prisma.company.create({
      data: {
        accountantId,
        companyName: input.company_name,
        vkn: input.vkn,
        clientCode,
        passwordHash,
        allocatedQuota: input.allocated_quota
      }
    });

    return res.status(201).json({
      company: {
        id: company.id,
        company_name: company.companyName,
        vkn: company.vkn,
        client_code: company.clientCode,
        mobile_username: company.clientCode,
        allocated_quota: company.allocatedQuota,
        used_quota: 0,
        remaining_quota: company.allocatedQuota,
        pending_receipt_count: 0,
        last_uploaded_at: null,
        is_active: company.isActive
      },
      mobile_username: company.clientCode,
      temporary_password: plainPassword
    });
  } catch (error) {
    return next(error);
  }
});

companiesRouter.get("/quota-summary", async (req, res, next) => {
  try {
    const { accountantId } = (req as AccountantRequest).auth;
    const { start, end } = monthBounds();
    const accountant = await prisma.accountant.findUnique({
      where: { id: accountantId },
      select: { totalMonthlyQuota: true }
    });

    if (!accountant) {
      return res.status(404).json({ message: "Mali musavir bulunamadi." });
    }

    const usedQuota = await prisma.receipt.count({
      where: {
        company: { accountantId },
        createdAt: {
          gte: start,
          lt: end
        }
      }
    });

    return res.json({
      total_monthly_quota: accountant.totalMonthlyQuota,
      used_quota: usedQuota,
      remaining_quota: Math.max(accountant.totalMonthlyQuota - usedQuota, 0)
    });
  } catch (error) {
    return next(error);
  }
});
