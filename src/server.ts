import { app } from "./app.js";
import { env } from "./config/env.js";
import { startReceiptImageCleanupCron } from "./jobs/receiptImageCleanupCron.js";

app.listen(env.PORT, () => {
  console.log(`API listening on port ${env.PORT}`);
});

startReceiptImageCleanupCron();
