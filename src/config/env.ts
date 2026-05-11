import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  DATABASE_URL: z.string().min(1).optional(),
  JWT_SECRET: z.string().min(16).default("development-secret-change-me"),
  JWT_EXPIRES_IN: z.string().default("7d"),
  PORT: z.coerce.number().int().positive().default(3000),
  OCR_BASE_URL: z.string().url().default("http://localhost:4000"),
  OCR_API_KEY: z.string().min(1).default("dev-ocr-key"),
  OCR_TIMEOUT_MS: z.coerce.number().int().positive().default(15000)
});

export const env = envSchema.parse(process.env);
