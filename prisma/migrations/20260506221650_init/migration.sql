-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "ReceiptStatus" AS ENUM ('pending', 'approved', 'rejected');

-- CreateTable
CREATE TABLE "Accountants" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "total_monthly_quota" INTEGER NOT NULL,
    "used_quota" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Accountants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Companies" (
    "id" UUID NOT NULL,
    "accountant_id" UUID NOT NULL,
    "company_name" TEXT NOT NULL,
    "vkn" TEXT NOT NULL,
    "client_code" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Companies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Account_Codes" (
    "id" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "category_name" TEXT NOT NULL,
    "account_code" TEXT NOT NULL,

    CONSTRAINT "Account_Codes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Receipts" (
    "id" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "image_url" TEXT,
    "receipt_date" TIMESTAMP(3) NOT NULL,
    "receipt_no" TEXT NOT NULL,
    "vendor_vkn" TEXT NOT NULL,
    "total_amount" DECIMAL(12,2) NOT NULL,
    "tax_amount" DECIMAL(12,2) NOT NULL,
    "tax_rate" DECIMAL(5,2) NOT NULL,
    "category" TEXT NOT NULL,
    "confidence_score" DECIMAL(5,4),
    "status" "ReceiptStatus" NOT NULL DEFAULT 'pending',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Receipts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Accountants_email_key" ON "Accountants"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Companies_client_code_key" ON "Companies"("client_code");

-- CreateIndex
CREATE INDEX "Companies_accountant_id_idx" ON "Companies"("accountant_id");

-- CreateIndex
CREATE UNIQUE INDEX "Companies_accountant_id_vkn_key" ON "Companies"("accountant_id", "vkn");

-- CreateIndex
CREATE INDEX "Account_Codes_company_id_idx" ON "Account_Codes"("company_id");

-- CreateIndex
CREATE UNIQUE INDEX "Account_Codes_company_id_category_name_key" ON "Account_Codes"("company_id", "category_name");

-- CreateIndex
CREATE INDEX "Receipts_company_id_idx" ON "Receipts"("company_id");

-- CreateIndex
CREATE INDEX "Receipts_status_idx" ON "Receipts"("status");

-- CreateIndex
CREATE UNIQUE INDEX "Receipts_company_id_vendor_vkn_receipt_no_key" ON "Receipts"("company_id", "vendor_vkn", "receipt_no");

-- AddForeignKey
ALTER TABLE "Companies" ADD CONSTRAINT "Companies_accountant_id_fkey" FOREIGN KEY ("accountant_id") REFERENCES "Accountants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Account_Codes" ADD CONSTRAINT "Account_Codes_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "Companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Receipts" ADD CONSTRAINT "Receipts_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "Companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;
