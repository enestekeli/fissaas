import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  DuplicateReceiptError,
  processOcrReceipt
} from "./receiptProcessingService.js";

const mocks = vi.hoisted(() => ({
  transaction: vi.fn(),
  companyFindUnique: vi.fn(),
  receiptFindFirst: vi.fn(),
  accountCodeFindUnique: vi.fn(),
  receiptCreate: vi.fn(),
  companyUpdate: vi.fn(),
  accountantUpdate: vi.fn()
}));

vi.mock("../db/prisma.js", () => ({
  prisma: {
    $transaction: mocks.transaction
  }
}));

const baseOcrData = {
  receipt_date: "2026-05-07",
  receipt_no: "A123456",
  vendor_vkn: "1234567890",
  total_amount: 500,
  tax_amount: 100,
  tax_rate: 20,
  category: "Akaryakit",
  confidence_score: 95
};

function wireTransaction() {
  mocks.transaction.mockImplementation((handler) =>
    handler({
      company: {
        findUnique: mocks.companyFindUnique,
        update: mocks.companyUpdate
      },
      receipt: {
        findFirst: mocks.receiptFindFirst,
        create: mocks.receiptCreate
      },
      accountCode: {
        findUnique: mocks.accountCodeFindUnique
      },
      accountant: {
        update: mocks.accountantUpdate
      }
    })
  );
}

describe("processOcrReceipt", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    wireTransaction();
    mocks.companyFindUnique.mockResolvedValue({
      id: "4f65b2d1-cbc4-42cc-a2b2-9a79a2e12a9a",
      accountantId: "0dcfbc87-1f49-4e66-94a6-e8d8ff7e9c60"
    });
    mocks.receiptFindFirst.mockResolvedValue(null);
    mocks.accountCodeFindUnique.mockResolvedValue({ accountCode: "760.02.04" });
    mocks.receiptCreate.mockImplementation(({ data }) =>
      Promise.resolve({
        id: "receipt-id",
        ...data
      })
    );
  });

  it("creates an approved receipt with the mapped TDHP account code", async () => {
    const result = await processOcrReceipt({
      companyId: "4f65b2d1-cbc4-42cc-a2b2-9a79a2e12a9a",
      imageUrl: "https://cdn.example.com/receipt.jpg",
      ocrData: baseOcrData
    });

    expect(result.status).toBe("approved");
    expect(result.account_code).toBe("760.02.04");
    expect(mocks.receiptCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        accountCode: "760.02.04",
        status: "approved",
        confidenceScore: 95
      })
    });
    expect(mocks.companyUpdate).toHaveBeenCalledWith({
      where: { id: "4f65b2d1-cbc4-42cc-a2b2-9a79a2e12a9a" },
      data: { usedQuota: { increment: 1 } }
    });
    expect(mocks.accountantUpdate).toHaveBeenCalledWith({
      where: { id: "0dcfbc87-1f49-4e66-94a6-e8d8ff7e9c60" },
      data: { usedQuota: { increment: 1 } }
    });
  });

  it("keeps account code null and status pending when confidence is below 90", async () => {
    mocks.accountCodeFindUnique.mockResolvedValue(null);

    await processOcrReceipt({
      companyId: "4f65b2d1-cbc4-42cc-a2b2-9a79a2e12a9a",
      ocrData: {
        ...baseOcrData,
        confidence_score: 89
      }
    });

    expect(mocks.receiptCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        accountCode: null,
        status: "pending"
      })
    });
  });

  it("stops immediately when the same vendor vkn, receipt no and date already exist", async () => {
    mocks.receiptFindFirst.mockResolvedValue({ id: "existing-receipt" });

    await expect(
      processOcrReceipt({
        companyId: "4f65b2d1-cbc4-42cc-a2b2-9a79a2e12a9a",
        ocrData: baseOcrData
      })
    ).rejects.toBeInstanceOf(DuplicateReceiptError);

    expect(mocks.accountCodeFindUnique).not.toHaveBeenCalled();
    expect(mocks.receiptCreate).not.toHaveBeenCalled();
    expect(mocks.companyUpdate).not.toHaveBeenCalled();
    expect(mocks.accountantUpdate).not.toHaveBeenCalled();
  });
});
