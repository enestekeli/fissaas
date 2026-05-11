import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import type { AuthTokenPayload } from "../utils/tokens.js";

export interface AccountantRequest extends Request {
  auth: AuthTokenPayload & { accountantId: string; role: "accountant" };
}

export function requireAccountantAuth(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const authHeader = req.header("authorization");
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: "Oturum tokeni gerekli." });
  }

  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as AuthTokenPayload;

    if (payload.role !== "accountant" || !payload.accountantId) {
      return res.status(403).json({ message: "Bu islem icin mali musavir yetkisi gerekli." });
    }

    (req as AccountantRequest).auth = {
      ...payload,
      role: "accountant",
      accountantId: payload.accountantId
    };

    return next();
  } catch {
    return res.status(401).json({ message: "Gecersiz veya suresi dolmus token." });
  }
}
