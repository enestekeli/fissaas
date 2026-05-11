import cors from "cors";
import express, { ErrorRequestHandler } from "express";
import path from "node:path";
import { ZodError } from "zod";
import { authRouter } from "./routes/auth.js";
import { accountantReceiptsRouter } from "./routes/accountantReceipts.js";
import { accountantProfileRouter } from "./routes/accountantProfile.js";
import { accountCodesRouter } from "./routes/accountCodes.js";
import { companiesRouter } from "./routes/companies.js";
import { exportRouter } from "./routes/export.js";
import { receiptsRouter } from "./routes/receipts.js";

export const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRouter);
app.use("/api/accountant", accountantProfileRouter);
app.use("/api/companies", companiesRouter);
app.use("/api/account-codes", accountCodesRouter);
app.use("/api/receipts", receiptsRouter);
app.use("/api/accountant/receipts", accountantReceiptsRouter);
app.use("/api/export", exportRouter);

const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ZodError) {
    return res.status(400).json({
      message: "Geçersiz istek verisi.",
      issues: error.issues
    });
  }

  console.error(error);
  return res.status(500).json({ message: "Beklenmeyen bir hata oluştu." });
};

app.use(errorHandler);
