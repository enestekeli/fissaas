import fs from "node:fs/promises";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { cleanupExpiredReceiptImages } from "./receiptImageCleanupService.js";

const mocks = vi.hoisted(() => ({
  receiptFindMany: vi.fn(),
  receiptUpdate: vi.fn()
}));

vi.mock("../db/prisma.js", () => ({
  prisma: {
    receipt: {
      findMany: mocks.receiptFindMany,
      update: mocks.receiptUpdate
    }
  }
}));

describe("cleanupExpiredReceiptImages", () => {
  const receiptPath = path.join(process.cwd(), "uploads", "receipts", "cleanup-test.jpg");

  beforeEach(async () => {
    vi.clearAllMocks();
    await fs.mkdir(path.dirname(receiptPath), { recursive: true });
    await fs.writeFile(receiptPath, "image");
  });

  it("deletes only the physical image and keeps receipt text data", async () => {
    mocks.receiptFindMany.mockResolvedValue([
      {
        id: "receipt-id",
        imageUrl: "http://localhost:3000/uploads/receipts/cleanup-test.jpg"
      }
    ]);

    const result = await cleanupExpiredReceiptImages(new Date("2026-05-07T03:00:00.000Z"));

    await expect(fs.access(receiptPath)).rejects.toThrow();
    expect(result).toEqual({ scanned: 1, deleted: 1 });
    expect(mocks.receiptUpdate).toHaveBeenCalledWith({
      where: { id: "receipt-id" },
      data: { imageUrl: null }
    });
  });
});
