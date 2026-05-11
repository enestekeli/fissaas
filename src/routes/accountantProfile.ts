import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db/prisma.js";
import {
  type AccountantRequest,
  requireAccountantAuth
} from "../middleware/requireAccountantAuth.js";

export const accountantProfileRouter = Router();

accountantProfileRouter.use(requireAccountantAuth);

const updateProfileSchema = z.object({
  name: z.string().trim().min(2),
  email: z.string().trim().email()
});

function toProfile(accountant: {
  id: string;
  name: string;
  email: string;
  totalMonthlyQuota: number;
  usedQuota: number;
  createdAt: Date;
}) {
  return {
    id: accountant.id,
    name: accountant.name,
    email: accountant.email,
    total_monthly_quota: accountant.totalMonthlyQuota,
    used_quota: accountant.usedQuota,
    created_at: accountant.createdAt.toISOString()
  };
}

accountantProfileRouter.get("/me", async (req, res, next) => {
  try {
    const { accountantId } = (req as unknown as AccountantRequest).auth;
    const accountant = await prisma.accountant.findUnique({
      where: { id: accountantId }
    });

    if (!accountant) {
      return res.status(404).json({ message: "Mali musavir bulunamadi." });
    }

    return res.json({ profile: toProfile(accountant) });
  } catch (error) {
    return next(error);
  }
});

accountantProfileRouter.patch("/me", async (req, res, next) => {
  try {
    const { accountantId } = (req as unknown as AccountantRequest).auth;
    const input = updateProfileSchema.parse(req.body);
    const accountant = await prisma.accountant.update({
      where: { id: accountantId },
      data: {
        name: input.name,
        email: input.email.toLowerCase()
      }
    });

    return res.json({ profile: toProfile(accountant) });
  } catch (error) {
    return next(error);
  }
});
