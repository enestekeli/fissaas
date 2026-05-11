ALTER TABLE "Companies" ADD COLUMN "used_quota" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "Receipts" ADD COLUMN "account_code" TEXT;

ALTER TABLE "Receipts" ALTER COLUMN "confidence_score" TYPE DECIMAL(5,2);

DROP INDEX IF EXISTS "Receipts_company_id_vendor_vkn_receipt_no_key";

CREATE UNIQUE INDEX "Receipts_company_id_vendor_vkn_receipt_no_receipt_date_key"
ON "Receipts"("company_id", "vendor_vkn", "receipt_no", "receipt_date");
