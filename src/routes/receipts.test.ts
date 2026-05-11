import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../app.js";
import { env } from "../config/env.js";

const mocks = vi.hoisted(() => ({
  countReceipts: vi.fn(),
  aggregateReceipts: vi.fn(),
  findManyReceipts: vi.fn(),
  groupByReceipts: vi.fn(),
  findUniqueCompany: vi.fn(),
  transaction: vi.fn(),
  txCompanyFindUnique: vi.fn(),
  txReceiptCreate: vi.fn(),
  txCompanyUpdate: vi.fn(),
  txAccountantUpdate: vi.fn(),
  analyzeReceiptImage: vi.fn(),
  processOcrReceipt: vi.fn(),
  OcrServiceError: class OcrServiceError extends Error {
    code: string;
    retryable: boolean;

    constructor(params: { code: string; message: string; retryable: boolean }) {
      super(params.message);
      this.code = params.code;
      this.retryable = params.retryable;
    }
  },
  DuplicateReceiptError: class DuplicateReceiptError extends Error {}
}));

vi.mock("../db/prisma.js", () => ({
  prisma: {
    $transaction: mocks.transaction,
    receipt: {
      count: mocks.countReceipts,
      aggregate: mocks.aggregateReceipts,
      findMany: mocks.findManyReceipts,
      groupBy: mocks.groupByReceipts
    },
    company: {
      findUnique: mocks.findUniqueCompany
    }
  }
}));

vi.mock("../services/ocrClient.js", () => ({
  analyzeReceiptImage: mocks.analyzeReceiptImage,
  OcrServiceError: mocks.OcrServiceError
}));

vi.mock("../services/receiptProcessingService.js", () => ({
  processOcrReceipt: mocks.processOcrReceipt,
  DuplicateReceiptError: mocks.DuplicateReceiptError
}));

function companyToken() {
  return jwt.sign(
    {
      sub: "4f65b2d1-cbc4-42cc-a2b2-9a79a2e12a9a",
      role: "company",
      companyId: "4f65b2d1-cbc4-42cc-a2b2-9a79a2e12a9a",
      accountantId: "0dcfbc87-1f49-4e66-94a6-e8d8ff7e9c60"
    },
    env.JWT_SECRET
  );
}

describe("mobile receipt routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.transaction.mockImplementation((handler) =>
      handler({
        company: {
          findUnique: mocks.txCompanyFindUnique,
          update: mocks.txCompanyUpdate
        },
        receipt: {
          create: mocks.txReceiptCreate
        },
        accountant: {
          update: mocks.txAccountantUpdate
        }
      })
    );
    mocks.txCompanyFindUnique.mockResolvedValue({
      id: "4f65b2d1-cbc4-42cc-a2b2-9a79a2e12a9a",
      vkn: "1234567890",
      accountantId: "0dcfbc87-1f49-4e66-94a6-e8d8ff7e9c60"
    });
    mocks.txReceiptCreate.mockResolvedValue({ id: "pending-receipt-id" });
  });

  it("uploads one or more receipt images and persists OCR results", async () => {
    mocks.analyzeReceiptImage.mockResolvedValue({
      receipt_date: "2026-05-07",
      receipt_no: "A123",
      vendor_vkn: "1234567890",
      total_amount: 100,
      tax_amount: 20,
      tax_rate: 20,
      category: "Akaryakit",
      confidence_score: 96
    });
    mocks.processOcrReceipt.mockResolvedValue({
      status: "approved",
      receipt: { id: "receipt-id-1" }
    });

    const response = await request(app)
      .post("/api/receipts/upload")
      .set("Authorization", `Bearer ${companyToken()}`)
      .attach("images", Buffer.from("fake-image-one"), {
        filename: "receipt-1.jpg",
        contentType: "image/jpeg"
      });

    expect(response.status).toBe(201);
    expect(response.body.processed).toHaveLength(1);
    expect(response.body.processed[0]).toEqual(expect.objectContaining({
      original_name: "receipt-1.jpg",
      status: "approved",
      receipt_id: "receipt-id-1"
    }));
    expect(response.body.pending_failures).toHaveLength(0);
    expect(mocks.analyzeReceiptImage).toHaveBeenCalledTimes(1);
    expect(mocks.processOcrReceipt).toHaveBeenCalledTimes(1);
  });

  it("requires a company token for upload", async () => {
    const response = await request(app)
      .post("/api/receipts/upload")
      .attach("images", Buffer.from("fake-image"), {
        filename: "receipt.jpg",
        contentType: "image/jpeg"
      });

    expect(response.status).toBe(401);
  });

  it("returns duplicate error when OCR output maps to an existing receipt", async () => {
    mocks.analyzeReceiptImage.mockResolvedValue({
      receipt_date: "2026-05-07",
      receipt_no: "A123",
      vendor_vkn: "1234567890",
      total_amount: 100,
      tax_amount: 20,
      tax_rate: 20,
      category: "Akaryakit",
      confidence_score: 96
    });
    mocks.processOcrReceipt.mockRejectedValue(new mocks.DuplicateReceiptError());

    const response = await request(app)
      .post("/api/receipts/upload")
      .set("Authorization", `Bearer ${companyToken()}`)
      .attach("images", Buffer.from("fake-image"), {
        filename: "receipt-dup.jpg",
        contentType: "image/jpeg"
      });

    expect(response.status).toBe(409);
    expect(response.body.message).toBe("Bu fis daha once yuklenmis.");
  });

  it("creates a pending receipt when OCR fails with retryable error", async () => {
    mocks.analyzeReceiptImage.mockRejectedValue(new mocks.OcrServiceError({
      code: "OCR_TIMEOUT",
      message: "OCR timeout",
      retryable: true
    }));

    const response = await request(app)
      .post("/api/receipts/upload")
      .set("Authorization", `Bearer ${companyToken()}`)
      .attach("images", Buffer.from("fake-image"), {
        filename: "receipt-timeout.jpg",
        contentType: "image/jpeg"
      });

    expect(response.status).toBe(201);
    expect(response.body.processed).toHaveLength(0);
    expect(response.body.pending_failures).toHaveLength(1);
    expect(response.body.pending_failures[0]).toEqual(expect.objectContaining({
      original_name: "receipt-timeout.jpg",
      receipt_id: "pending-receipt-id",
      error_code: "OCR_TIMEOUT",
      retryable: true
    }));
    expect(mocks.txReceiptCreate).toHaveBeenCalledTimes(1);
  });

  it("returns the current month receipt summary", async () => {
    mocks.countReceipts.mockResolvedValueOnce(4);
    mocks.countReceipts.mockResolvedValueOnce(3);
    mocks.aggregateReceipts.mockResolvedValue({
      _sum: {
        totalAmount: "1250.75",
        taxAmount: "208.46"
      }
    });
    mocks.findManyReceipts.mockResolvedValue([]);
    mocks.groupByReceipts.mockResolvedValue([]);
    mocks.findUniqueCompany.mockResolvedValue({ allocatedQuota: 20 });

    const response = await request(app)
      .get("/api/receipts/summary")
      .set("Authorization", `Bearer ${companyToken()}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual(expect.objectContaining({
      receipt_count: 4,
      total_expense: 1250.75,
      total_tax: 208.46,
      previous_month_count: 3,
      budget: expect.objectContaining({
        allocated: 20,
        used: 4
      }),
      recent_receipts: [],
      category_breakdown: []
    }));
    expect(mocks.countReceipts).toHaveBeenCalledTimes(2);
  });
});
