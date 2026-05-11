import { PrismaClient, type ReceiptStatus } from "@prisma/client";

const prisma = new PrismaClient();

const CATEGORIES: Array<{ name: string; accountCode: string }> = [
  { name: "Akaryakit", accountCode: "760.02.04" },
  { name: "Yemek", accountCode: "770.01.01" },
  { name: "Kirtasiye", accountCode: "770.03.02" },
  { name: "Otopark", accountCode: "770.07.03" },
  { name: "Konaklama", accountCode: "760.05.01" },
  { name: "Kargo", accountCode: "770.09.02" },
  { name: "Ofis Gideri", accountCode: "770.11.01" }
];

function randomInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickOne<T>(values: T[]): T {
  return values[randomInt(0, values.length - 1)];
}

function round2(value: number) {
  return Number(value.toFixed(2));
}

function randomVkn() {
  let out = "";
  for (let i = 0; i < 10; i += 1) out += randomInt(0, 9).toString();
  return out;
}

function chooseStatus(): ReceiptStatus {
  const chance = Math.random();
  if (chance < 0.75) return "approved";
  if (chance < 0.95) return "pending";
  return "rejected";
}

function generateMonthlyReceipts(companyId: string, year: number, monthIndex: number, count: number) {
  const data: Array<{
    companyId: string;
    imageUrl: string | null;
    receiptDate: Date;
    createdAt: Date;
    receiptNo: string;
    vendorVkn: string;
    totalAmount: number;
    taxAmount: number;
    taxRate: number;
    category: string;
    accountCode: string | null;
    confidenceScore: number;
    status: ReceiptStatus;
  }> = [];

  for (let i = 0; i < count; i += 1) {
    const category = pickOne(CATEGORIES);
    const missingKdv = Math.random() < 0.12;
    const taxRate = missingKdv ? 0 : pickOne([1, 10, 20]);
    const netAmount = randomInt(90, 5000) + randomInt(0, 99) / 100;
    const taxAmount = missingKdv ? 0 : round2((netAmount * taxRate) / 100);
    const totalAmount = round2(netAmount + taxAmount);
    const day = randomInt(1, 28);
    const receiptDate = new Date(Date.UTC(year, monthIndex, day));
    const createdAt = new Date(
      Date.UTC(
        year,
        monthIndex,
        day,
        randomInt(8, 20),
        randomInt(0, 59),
        randomInt(0, 59)
      )
    );
    const status = chooseStatus();
    const noSuffix = `${randomInt(1000, 9999)}${randomInt(10, 99)}`;

    data.push({
      companyId,
      imageUrl: null,
      receiptDate,
      createdAt,
      receiptNo: `RND-${year}${String(monthIndex + 1).padStart(2, "0")}-${noSuffix}-${i}`,
      vendorVkn: randomVkn(),
      totalAmount,
      taxAmount,
      taxRate,
      category: category.name,
      accountCode: missingKdv ? null : Math.random() < 0.85 ? category.accountCode : null,
      confidenceScore: round2(randomInt(68, 99) + Math.random()),
      status
    });
  }

  return data;
}

async function main() {
  const companies = await prisma.company.findMany({
    where: { isActive: true },
    select: { id: true, companyName: true },
    orderBy: { companyName: "asc" }
  });

  if (companies.length === 0) {
    console.log("Aktif sirket bulunamadi. Once temel seed calistirin.");
    return;
  }

  await prisma.receipt.deleteMany({
    where: { receiptNo: { startsWith: "RND-" } }
  });

  const now = new Date();
  const allRows: Parameters<typeof prisma.receipt.createMany>[0]["data"] = [];

  for (const company of companies) {
    for (let monthBack = 0; monthBack < 8; monthBack += 1) {
      const seedDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - monthBack, 1));
      const monthlyCount = randomInt(10, 24);
      const rows = generateMonthlyReceipts(
        company.id,
        seedDate.getUTCFullYear(),
        seedDate.getUTCMonth(),
        monthlyCount
      );
      allRows.push(...rows);
    }
  }

  if (allRows.length > 0) {
    await prisma.receipt.createMany({ data: allRows });
  }

  const totalCount = await prisma.receipt.count();
  console.log(`Gecmis tarihli demo fisler eklendi: ${allRows.length} kayit`);
  console.log(`Toplam fis sayisi: ${totalCount}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
