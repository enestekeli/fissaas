import fs from "node:fs/promises";
import path from "node:path";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { signAuthToken } from "../src/utils/tokens.js";

const prisma = new PrismaClient();

const demoAccountant = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "Demo Mali Musavir",
  email: "demo@fiss.test",
  password: "Demo12345",
  totalMonthlyQuota: 500
};

const companies = [
  {
    id: "22222222-2222-4222-8222-222222222222",
    companyName: "Nova Yazilim Ltd.",
    vkn: "1234567890",
    clientCode: "NOVA01",
    password: "Mobil123",
    allocatedQuota: 150
  },
  {
    id: "33333333-3333-4333-8333-333333333333",
    companyName: "Atlas Gida A.S.",
    vkn: "9876543210",
    clientCode: "ATLAS1",
    password: "Mobil123",
    allocatedQuota: 120
  }
];

function monthDate(day: number) {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), day));
}

async function writeDemoReceiptImage(filename: string) {
  const uploadDir = path.join(process.cwd(), "uploads", "receipts");
  await fs.mkdir(uploadDir, { recursive: true });
  const filePath = path.join(uploadDir, filename);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="1040">
  <rect width="100%" height="100%" fill="#fffaf0"/>
  <rect x="56" y="48" width="608" height="944" rx="18" fill="#ffffff" stroke="#222" stroke-width="3"/>
  <text x="90" y="130" font-family="Arial" font-size="42" font-weight="700">DEMO FIS</text>
  <text x="90" y="210" font-family="Arial" font-size="30">Tarih: ${monthDate(7).toISOString().slice(0, 10)}</text>
  <text x="90" y="270" font-family="Arial" font-size="30">Fis No: ${filename.replace(".svg", "")}</text>
  <text x="90" y="330" font-family="Arial" font-size="30">VKN: 1234567890</text>
  <line x1="90" y1="390" x2="620" y2="390" stroke="#222" stroke-width="2"/>
  <text x="90" y="470" font-family="Arial" font-size="34">Toplam: 500.00 TL</text>
  <text x="90" y="530" font-family="Arial" font-size="34">KDV: 100.00 TL</text>
  <text x="90" y="620" font-family="Arial" font-size="26">Bu gorsel seed verisi icindir.</text>
</svg>`;
  await fs.writeFile(filePath, svg, "utf8");
  return `http://localhost:3000/uploads/receipts/${filename}`;
}

async function main() {
  const accountantPasswordHash = await bcrypt.hash(demoAccountant.password, 10);

  await prisma.accountant.upsert({
    where: { email: demoAccountant.email },
    update: {
      name: demoAccountant.name,
      passwordHash: accountantPasswordHash,
      totalMonthlyQuota: demoAccountant.totalMonthlyQuota,
      usedQuota: 6
    },
    create: {
      id: demoAccountant.id,
      name: demoAccountant.name,
      email: demoAccountant.email,
      passwordHash: accountantPasswordHash,
      totalMonthlyQuota: demoAccountant.totalMonthlyQuota,
      usedQuota: 6
    }
  });

  for (const company of companies) {
    await prisma.company.upsert({
      where: { clientCode: company.clientCode },
      update: {
        accountantId: demoAccountant.id,
        companyName: company.companyName,
        vkn: company.vkn,
        passwordHash: await bcrypt.hash(company.password, 10),
        allocatedQuota: company.allocatedQuota,
        usedQuota: company.id === companies[0].id ? 4 : 1,
        isActive: true
      },
      create: {
        id: company.id,
        accountantId: demoAccountant.id,
        companyName: company.companyName,
        vkn: company.vkn,
        clientCode: company.clientCode,
        passwordHash: await bcrypt.hash(company.password, 10),
        allocatedQuota: company.allocatedQuota,
        usedQuota: company.id === companies[0].id ? 4 : 1,
        isActive: true
      }
    });
  }

  await prisma.accountCode.createMany({
    data: [
      { companyId: companies[0].id, categoryName: "Akaryakit", accountCode: "760.02.04" },
      { companyId: companies[0].id, categoryName: "Yemek", accountCode: "770.01.01" },
      { companyId: companies[0].id, categoryName: "Kirtasiye", accountCode: "770.03.02" },
      { companyId: companies[1].id, categoryName: "Yemek", accountCode: "760.01.08" }
    ],
    skipDuplicates: true
  });

  const imageOne = await writeDemoReceiptImage("A123456.svg");
  const imageTwo = await writeDemoReceiptImage("B987654.svg");

  await prisma.receipt.deleteMany({
    where: {
      companyId: {
        in: companies.map((company) => company.id)
      }
    }
  });

  await prisma.receipt.createMany({
    data: [
      {
        companyId: companies[0].id,
        imageUrl: imageOne,
        receiptDate: monthDate(7),
        receiptNo: "A123456",
        vendorVkn: "1234567890",
        totalAmount: 500,
        taxAmount: 100,
        taxRate: 20,
        category: "Akaryakit",
        accountCode: "760.02.04",
        confidenceScore: 95,
        status: "approved"
      },
      {
        companyId: companies[0].id,
        imageUrl: imageTwo,
        receiptDate: monthDate(8),
        receiptNo: "B987654",
        vendorVkn: "5555555555",
        totalAmount: 240,
        taxAmount: 40,
        taxRate: 20,
        category: "Yemek",
        accountCode: "770.01.01",
        confidenceScore: 78,
        status: "pending"
      },
      {
        companyId: companies[0].id,
        imageUrl: null,
        receiptDate: monthDate(9),
        receiptNo: "C111222",
        vendorVkn: "6666666666",
        totalAmount: 1250,
        taxAmount: 208.33,
        taxRate: 20,
        category: "Kirtasiye",
        accountCode: "770.03.02",
        confidenceScore: 91,
        status: "approved"
      },
      {
        companyId: companies[0].id,
        imageUrl: null,
        receiptDate: monthDate(10),
        receiptNo: "E444555",
        vendorVkn: "8888888888",
        totalAmount: 320,
        taxAmount: 53.33,
        taxRate: 20,
        category: "Otopark",
        accountCode: null,
        confidenceScore: 94,
        status: "approved"
      },
      {
        companyId: companies[1].id,
        imageUrl: null,
        receiptDate: monthDate(6),
        receiptNo: "D222333",
        vendorVkn: "7777777777",
        totalAmount: 860,
        taxAmount: 143.33,
        taxRate: 20,
        category: "Yemek",
        accountCode: "760.01.08",
        confidenceScore: 88,
        status: "pending"
      }
    ]
  });

  const token = signAuthToken({
    sub: demoAccountant.id,
    role: "accountant",
    accountantId: demoAccountant.id
  });

  console.log("Seed tamamlandi.");
  console.log(`Mali musavir: ${demoAccountant.email} / ${demoAccountant.password}`);
  console.log(`Mobil demo: ${companies[0].clientCode} / ${companies[0].password}`);
  console.log(`Dashboard token: ${token}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
