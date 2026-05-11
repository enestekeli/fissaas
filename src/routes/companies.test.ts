import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../app.js";
import { env } from "../config/env.js";

const mocks = vi.hoisted(() => ({
  findManyCompanies: vi.fn(),
  findUniqueCompany: vi.fn(),
  aggregateCompany: vi.fn(),
  createCompany: vi.fn(),
  findUniqueAccountant: vi.fn(),
  countReceipts: vi.fn()
}));

vi.mock("../db/prisma.js", () => ({
  prisma: {
    accountant: {
      findUnique: mocks.findUniqueAccountant
    },
    company: {
      findMany: mocks.findManyCompanies,
      findUnique: mocks.findUniqueCompany,
      aggregate: mocks.aggregateCompany,
      create: mocks.createCompany
    },
    receipt: {
      count: mocks.countReceipts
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

describe("company management routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("lists only the accountant's companies with quota state", async () => {
    mocks.findManyCompanies.mockResolvedValue([
      {
        id: "4f65b2d1-cbc4-42cc-a2b2-9a79a2e12a9a",
        companyName: "Nova Yazılım Ltd.",
        vkn: "1234567890",
        clientCode: "NOVA01",
        allocatedQuota: 100,
        isActive: true,
        receipts: [
          { status: "pending", accountCode: null, createdAt: new Date("2026-05-07T10:00:00.000Z") }
        ],
        _count: { receipts: 7 }
      }
    ]);

    const response = await request(app)
      .get("/api/companies")
      .set("Authorization", `Bearer ${accountantToken()}`);

    expect(response.status).toBe(200);
    expect(response.body.companies[0]).toMatchObject({
      company_name: "Nova Yazılım Ltd.",
      used_quota: 7,
      remaining_quota: 93,
      pending_receipt_count: 1,
      last_uploaded_at: "2026-05-07T10:00:00.000Z"
    });
    expect(mocks.findManyCompanies).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { accountantId: "0dcfbc87-1f49-4e66-94a6-e8d8ff7e9c60" }
      })
    );
  });

  it("creates a company and returns the temporary mobile password", async () => {
    mocks.findUniqueAccountant.mockResolvedValue({ totalMonthlyQuota: 500 });
    mocks.aggregateCompany.mockResolvedValue({ _sum: { allocatedQuota: 120 } });
    mocks.findUniqueCompany.mockResolvedValueOnce(null).mockResolvedValueOnce(null);
    mocks.createCompany.mockResolvedValue({
      id: "4f65b2d1-cbc4-42cc-a2b2-9a79a2e12a9a",
      companyName: "Nova Yazılım Ltd.",
      vkn: "1234567890",
      clientCode: "AB12CD",
      allocatedQuota: 80,
      isActive: true
    });

    const response = await request(app)
      .post("/api/companies")
      .set("Authorization", `Bearer ${accountantToken()}`)
      .send({
        company_name: "Nova Yazılım Ltd.",
        vkn: "1234567890",
        allocated_quota: 80
      });

    expect(response.status).toBe(201);
    expect(response.body.company.client_code).toBe("AB12CD");
    expect(response.body.mobile_username).toBe("AB12CD");
    expect(response.body.temporary_password).toEqual(expect.any(String));
    expect(response.body.temporary_password.length).toBe(10);
    expect(mocks.createCompany).toHaveBeenCalledWith({
      data: expect.objectContaining({
        companyName: "Nova Yazılım Ltd.",
        vkn: "1234567890",
        allocatedQuota: 80
      })
    });
  });

  it("rejects creating a company when allocated quota exceeds the accountant total", async () => {
    mocks.findUniqueAccountant.mockResolvedValue({ totalMonthlyQuota: 150 });
    mocks.aggregateCompany.mockResolvedValue({ _sum: { allocatedQuota: 120 } });

    const response = await request(app)
      .post("/api/companies")
      .set("Authorization", `Bearer ${accountantToken()}`)
      .send({
        company_name: "Nova Yazılım Ltd.",
        vkn: "1234567890",
        allocated_quota: 80
      });

    expect(response.status).toBe(400);
    expect(mocks.createCompany).not.toHaveBeenCalled();
  });

  it("creates a company with accountant-provided mobile username", async () => {
    mocks.findUniqueAccountant.mockResolvedValue({ totalMonthlyQuota: 500 });
    mocks.aggregateCompany.mockResolvedValue({ _sum: { allocatedQuota: 120 } });
    mocks.findUniqueCompany
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null);
    mocks.createCompany.mockResolvedValue({
      id: "4f65b2d1-cbc4-42cc-a2b2-9a79a2e12a9a",
      companyName: "Nova Yazilim Ltd.",
      vkn: "1234567890",
      clientCode: "NOVA_MOBIL",
      allocatedQuota: 80,
      isActive: true
    });

    const response = await request(app)
      .post("/api/companies")
      .set("Authorization", `Bearer ${accountantToken()}`)
      .send({
        company_name: "Nova Yazilim Ltd.",
        vkn: "1234567890",
        allocated_quota: 80,
        mobile_username: "NOVA_MOBIL"
      });

    expect(response.status).toBe(201);
    expect(response.body.mobile_username).toBe("NOVA_MOBIL");
    expect(mocks.createCompany).toHaveBeenCalledWith({
      data: expect.objectContaining({
        clientCode: "NOVA_MOBIL"
      })
    });
  });

  it("returns quota summary for the accountant's current month usage", async () => {
    mocks.findUniqueAccountant.mockResolvedValue({ totalMonthlyQuota: 500 });
    mocks.countReceipts.mockResolvedValue(42);

    const response = await request(app)
      .get("/api/companies/quota-summary")
      .set("Authorization", `Bearer ${accountantToken()}`);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      total_monthly_quota: 500,
      used_quota: 42,
      remaining_quota: 458
    });
  });
});
