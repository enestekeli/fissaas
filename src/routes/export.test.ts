import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../app.js";
import { env } from "../config/env.js";

const mocks = vi.hoisted(() => ({
  receiptFindMany: vi.fn()
}));

vi.mock("../db/prisma.js", () => ({
  prisma: {
    receipt: {
      findMany: mocks.receiptFindMany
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

describe("export routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.receiptFindMany.mockResolvedValue([
      {
        receiptDate: new Date("2026-05-07T00:00:00.000Z"),
        receiptNo: "A123456",
        vendorVkn: "1234567890",
        totalAmount: "500.00",
        taxAmount: "100.00",
        taxRate: "20.00",
        category: "Akaryakit",
        accountCode: "760.02.04",
        company: {
          companyName: "Nova Yazilim Ltd.",
          vkn: "1234567890"
        }
      }
    ]);
  });

  it("returns approved receipts in Luca CSV order", async () => {
    const response = await request(app)
      .get("/api/export/luca")
      .set("Authorization", `Bearer ${accountantToken()}`);

    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toContain("text/csv");
    expect(response.text).toContain("Tarih,Evrak No,VKN,Matrah,KDV,Hesap Kodu,Aciklama");
    expect(response.text).toContain("2026-05-07,A123456,1234567890,400.00,100.00,760.02.04");
    expect(mocks.receiptFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: { not: "rejected" },
          receiptDate: expect.objectContaining({
            gte: expect.any(Date),
            lt: expect.any(Date)
          })
        })
      })
    );
  });

  it("exports receipts even when account code is missing", async () => {
    mocks.receiptFindMany.mockResolvedValue([
      {
        id: "receipt-id",
        receiptDate: new Date("2026-05-07T00:00:00.000Z"),
        receiptNo: "A123456",
        vendorVkn: "1234567890",
        totalAmount: "500.00",
        taxAmount: "100.00",
        taxRate: "20.00",
        category: "Akaryakit",
        accountCode: null,
        company: {
          companyName: "Nova Yazilim Ltd.",
          vkn: "1234567890"
        }
      }
    ]);

    const response = await request(app)
      .get("/api/export/luca?month=2026-05")
      .set("Authorization", `Bearer ${accountantToken()}`);

    expect(response.status).toBe(200);
    expect(response.text).toContain("2026-05-07,A123456,1234567890,400.00,100.00,,");
  });
});
