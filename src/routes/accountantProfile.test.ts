import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../app.js";
import { env } from "../config/env.js";

const mocks = vi.hoisted(() => ({
  accountantFindUnique: vi.fn(),
  accountantUpdate: vi.fn()
}));

vi.mock("../db/prisma.js", () => ({
  prisma: {
    accountant: {
      findUnique: mocks.accountantFindUnique,
      update: mocks.accountantUpdate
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

describe("accountant profile routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns accountant profile", async () => {
    mocks.accountantFindUnique.mockResolvedValue({
      id: "0dcfbc87-1f49-4e66-94a6-e8d8ff7e9c60",
      name: "Demo Mali Musavir",
      email: "demo@fiss.test",
      totalMonthlyQuota: 500,
      usedQuota: 12,
      createdAt: new Date("2026-05-01T00:00:00.000Z")
    });

    const response = await request(app)
      .get("/api/accountant/me")
      .set("Authorization", `Bearer ${accountantToken()}`);

    expect(response.status).toBe(200);
    expect(response.body.profile).toMatchObject({
      name: "Demo Mali Musavir",
      email: "demo@fiss.test",
      total_monthly_quota: 500,
      used_quota: 12
    });
  });

  it("updates profile name and email", async () => {
    mocks.accountantUpdate.mockResolvedValue({
      id: "0dcfbc87-1f49-4e66-94a6-e8d8ff7e9c60",
      name: "Yeni Unvan",
      email: "yeni@fiss.test",
      totalMonthlyQuota: 500,
      usedQuota: 12,
      createdAt: new Date("2026-05-01T00:00:00.000Z")
    });

    const response = await request(app)
      .patch("/api/accountant/me")
      .set("Authorization", `Bearer ${accountantToken()}`)
      .send({ name: "Yeni Unvan", email: "YENI@FISS.TEST" });

    expect(response.status).toBe(200);
    expect(mocks.accountantUpdate).toHaveBeenCalledWith({
      where: { id: "0dcfbc87-1f49-4e66-94a6-e8d8ff7e9c60" },
      data: { name: "Yeni Unvan", email: "yeni@fiss.test" }
    });
  });
});
