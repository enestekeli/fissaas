import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../app.js";
import { env } from "../config/env.js";

const mocks = vi.hoisted(() => ({
  companyFindFirst: vi.fn(),
  companyUpdate: vi.fn(),
  accountantUpdate: vi.fn(),
  receiptFindMany: vi.fn(),
  receiptCount: vi.fn(),
  receiptCreate: vi.fn(),
  receiptUpdateMany: vi.fn()
}));

vi.mock("../db/prisma.js", () => ({
  prisma: {
    $transaction: async (callback: (tx: unknown) => Promise<unknown>) =>
      callback({
        receipt: {
          create: mocks.receiptCreate
        },
        company: {
          update: mocks.companyUpdate
        },
        accountant: {
          update: mocks.accountantUpdate
        }
      }),
    company: {
      findFirst: mocks.companyFindFirst
    },
    accountant: {
      update: mocks.accountantUpdate
    },
    receipt: {
      findMany: mocks.receiptFindMany,
      count: mocks.receiptCount,
      create: mocks.receiptCreate,
      updateMany: mocks.receiptUpdateMany
    }
  }
}));

function accountantToken() {
  return jwt.sign(
    {
      sub: "0dcfbc87-1f49-4e66-94a6-e8d8ff7e9c60",
      role: "accountant",
      accountantId: "0dcfbc87-1f49-4e66-94a6-e8d8ff7e9c60"
    },
    env.JWT_SECRET
  );
}

describe("accountant receipt operations", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.companyFindFirst.mockResolvedValue({
      id: "4f65b2d1-cbc4-42cc-a2b2-9a79a2e12a9a",
      companyName: "Nova Yazilim Ltd."
    });
    mocks.receiptFindMany.mockResolvedValue([]);
    mocks.receiptCount.mockResolvedValue(0);
    mocks.companyUpdate.mockResolvedValue({ id: "4f65b2d1-cbc4-42cc-a2b2-9a79a2e12a9a" });
    mocks.accountantUpdate.mockResolvedValue({ id: "0dcfbc87-1f49-4e66-94a6-e8d8ff7e9c60" });
    mocks.receiptCreate.mockResolvedValue({
      id: "f5c9505c-f8fc-49ac-9cd8-52cf8bb592c8",
      imageUrl: "http://localhost:3000/uploads/receipts/sample.jpg",
      createdAt: new Date("2026-05-11T00:00:00.000Z"),
      receiptDate: new Date("2026-05-11T00:00:00.000Z"),
      receiptNo: "UPL-20260511-123456-1",
      vendorVkn: "1234567890",
      totalAmount: 0,
      taxAmount: 0,
      taxRate: 0,
      category: "Bilinmeyen",
      accountCode: null,
      confidenceScore: null,
      status: "pending"
    });
  });

  it("lists receipts with status, month, missing account code alias and pagination filters", async () => {
    const response = await request(app)
      .get(
        "/api/accountant/receipts?company_id=4f65b2d1-cbc4-42cc-a2b2-9a79a2e12a9a&status=pending&missing_account_code=true&month=2026-05&page=2&limit=10"
      )
      .set("Authorization", `Bearer ${accountantToken()}`);

    expect(response.status).toBe(200);

    const firstCallArgs = mocks.receiptFindMany.mock.calls[0][0] as {
      where: { AND: Array<Record<string, unknown>> };
      skip: number;
      take: number;
    };

    const conditions = firstCallArgs.where.AND;
    const hasMissingKdvCondition = conditions.some((condition) =>
      JSON.stringify(condition).includes("\"taxAmount\":{\"lte\":0}")
    ) && conditions.some((condition) => JSON.stringify(condition).includes("\"taxRate\":{\"lte\":0}"));

    expect(mocks.receiptFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ AND: expect.any(Array) }),
        skip: 10,
        take: 10
      })
    );
    expect(conditions).toEqual(
      expect.arrayContaining([
        { companyId: "4f65b2d1-cbc4-42cc-a2b2-9a79a2e12a9a" },
        { status: "pending" }
      ])
    );
    expect(hasMissingKdvCondition).toBe(true);
  });

  it("applies low confidence filter without including missing kdv condition", async () => {
    const response = await request(app)
      .get(
        "/api/accountant/receipts?company_id=4f65b2d1-cbc4-42cc-a2b2-9a79a2e12a9a&low_confidence=true&month=2026-05&page=1&limit=25"
      )
      .set("Authorization", `Bearer ${accountantToken()}`);

    expect(response.status).toBe(200);

    const firstCallArgs = mocks.receiptFindMany.mock.calls[0][0] as {
      where: { AND: Array<Record<string, unknown>> };
    };
    const conditions = firstCallArgs.where.AND;

    const hasLowConfidenceCondition = conditions.some((condition) =>
      JSON.stringify(condition).includes("\"confidenceScore\":{\"lt\":90}")
    );
    const hasMissingKdvLteCondition = conditions.some((condition) =>
      JSON.stringify(condition).includes("\"taxAmount\":{\"lte\":0}") ||
      JSON.stringify(condition).includes("\"taxRate\":{\"lte\":0}")
    );

    expect(conditions).toEqual(
      expect.arrayContaining([
        { taxAmount: { gt: 0 } },
        { taxRate: { gt: 0 } }
      ])
    );
    expect(hasLowConfidenceCondition).toBe(true);
    expect(hasMissingKdvLteCondition).toBe(false);
  });

  it("bulk approves only eligible receipts with account codes", async () => {
    mocks.receiptFindMany.mockResolvedValue([{ id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa" }]);
    mocks.receiptUpdateMany.mockResolvedValue({ count: 1 });

    const response = await request(app)
      .post("/api/accountant/receipts/bulk-approve")
      .set("Authorization", `Bearer ${accountantToken()}`)
      .send({
        receipt_ids: [
          "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
          "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"
        ]
      });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      approved_count: 1,
      skipped_count: 1
    });
    expect(mocks.receiptUpdateMany).toHaveBeenCalledWith({
      where: { id: { in: ["aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"] } },
      data: { status: "approved" }
    });
  });

  it("uploads receipts to selected company for accountant", async () => {
    const response = await request(app)
      .post("/api/accountant/receipts/upload")
      .set("Authorization", `Bearer ${accountantToken()}`)
      .field("company_id", "4f65b2d1-cbc4-42cc-a2b2-9a79a2e12a9a")
      .attach("images", Buffer.from("fake-image-one"), {
        filename: "receipt-1.jpg",
        contentType: "image/jpeg"
      });

    expect(response.status).toBe(201);
    expect(response.body.uploaded_count).toBe(1);
    expect(response.body.company_id).toBe("4f65b2d1-cbc4-42cc-a2b2-9a79a2e12a9a");
    expect(mocks.receiptCreate).toHaveBeenCalledTimes(1);
    expect(mocks.companyUpdate).toHaveBeenCalledTimes(1);
    expect(mocks.accountantUpdate).toHaveBeenCalledTimes(1);
  });
});
