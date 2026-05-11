import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

type TokenRole = "accountant" | "company";

export interface AuthTokenPayload {
  sub: string;
  role: TokenRole;
  accountantId?: string;
  companyId?: string;
}

export function signAuthToken(payload: AuthTokenPayload) {
  const expiresIn = env.JWT_EXPIRES_IN as jwt.SignOptions["expiresIn"];

  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn
  });
}
