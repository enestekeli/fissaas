import cron from "node-cron";
import { cleanupExpiredReceiptImages } from "../services/receiptImageCleanupService.js";

export function startReceiptImageCleanupCron() {
  return cron.schedule(
    "0 3 * * *",
    async () => {
      try {
        const result = await cleanupExpiredReceiptImages();
        console.log(
          `Receipt image cleanup finished. scanned=${result.scanned} deleted=${result.deleted}`
        );
      } catch (error) {
        console.error("Receipt image cleanup failed.", error);
      }
    },
    {
      timezone: "Europe/Istanbul"
    }
  );
}
