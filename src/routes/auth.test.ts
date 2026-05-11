import bcrypt from "bcryptjs";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../app.js";

const mocks = vi.hoisted(() => ({
  findUniqueAccountant: vi.fn(),
  findUniqueCompany: vi.fn(),
  countReceipts: vi.fn()
}));

vi.mock("../db/prisma.js", () => ({
  prisma: {
    accountant: {
      findUnique: mocks.findUniqueAccountant
    },
    company: {
      findUnique: mocks.findUniqueCompany
    },
    receipt: {
      count: mocks.countReceipts
    }
  }
}));

describe("auth routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.JWT_SECRET = "test-secret-with-enough-length";
  });

  it("logs an accountant in with email and password", async () => {
    const passwordHash = await bcrypt.hash("secret123", 10);
    mocks.findUniqueAccountant.mockResolvedValue({
      id: "0dcfbc87-1f49-4e66-94a6-e8d8ff7e9c60",
      name: "Ayşe Yılmaz",
      email: "ayse@example.com",
      passwordHash,
      totalMonthlyQuota: 500,
      usedQuota: 12
    });

    const response = await request(app)
      .post("/api/auth/accountant/login")
      .send({ email: "ayse@example.com", password: "secret123" });

    expect(response.status).toBe(200);
    expect(response.body.token).toEqual(expect.any(String));
    expect(response.body.user.email).toBe("ayse@example.com");
  });

  it("logs a company in with client_code and password", async () => {
    const passwordHash = await bcrypt.hash("mobil123", 10);
    mocks.findUniqueCompany.mockResolvedValue({
      id: "4f65b2d1-cbc4-42cc-a2b2-9a79a2e12a9a",
      accountantId: "0dcfbc87-1f49-4e66-94a6-e8d8ff7e9c60",
      companyName: "Nova Yazılım Ltd.",
      vkn: "1234567890",
      clientCode: "NOVA-001",
      passwordHash,
      allocatedQuota: 50,
      isActive: true
    });
    mocks.countReceipts.mockResolvedValue(12);

    const response = await request(app)
      .post("/api/auth/company/login")
      .send({ client_code: "NOVA-001", password: "mobil123" });

    expect(response.status).toBe(200);
    expect(response.body.token).toEqual(expect.any(String));
    expect(response.body.user.client_code).toBe("NOVA-001");
  });

  it("rejects inactive company login", async () => {
    const passwordHash = await bcrypt.hash("mobil123", 10);
    mocks.findUniqueCompany.mockResolvedValue({
      id: "4f65b2d1-cbc4-42cc-a2b2-9a79a2e12a9a",
      accountantId: "0dcfbc87-1f49-4e66-94a6-e8d8ff7e9c60",
      companyName: "Nova Yazılım Ltd.",
      vkn: "1234567890",
      clientCode: "NOVA-001",
      passwordHash,
      isActive: false
    });

    const response = await request(app)
      .post("/api/auth/company/login")
      .send({ client_code: "NOVA-001", password: "mobil123" });

    expect(response.status).toBe(401);
  });
});
