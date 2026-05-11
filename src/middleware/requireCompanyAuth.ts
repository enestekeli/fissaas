import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import type { AuthTokenPayload } from "../utils/tokens.js";

export interface CompanyRequest extends Request {
  auth: AuthTokenPayload & { companyId: string; role: "company" };
}

export function requireCompanyAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.header("authorization");
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: "Oturum tokeni gerekli." });
  }

  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as AuthTokenPayload;

    if (payload.role !== "company" || !payload.companyId) {
      return res.status(403).json({ message: "Bu islem icin sirket yetkisi gerekli." });
    }

    (req as CompanyRequest).auth = {
      ...payload,
      role: "company",
      companyId: payload.companyId
    };

    return next();
  } catch {
    return res.status(401).json({ message: "Gecersiz veya suresi dolmus token." });
  }
}
