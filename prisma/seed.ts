import bcrypt from "bcryptjs";
import "dotenv/config";
import { Country, PrismaClient, Role } from "@prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

const adapter = new PrismaBetterSqlite3({
  url: process.env.DATABASE_URL || "file:./prisma/dev.db"
});
const prisma = new PrismaClient({ adapter });

if (!process.env.AUTH_SECRET && process.env.NODE_ENV === "production") {
  throw new Error("AUTH_SECRET is required in production.");
}

const secret = process.env.AUTH_SECRET || "liori-local-dev-secret-change-before-production";

async function main() {
  const adminPasswordHash = await bcrypt.hash(`admin123456${secret}`, 12);

  await prisma.user.upsert({
    where: { email: "admin@lioristudio.com" },
    update: {
      role: Role.ADMIN
    },
    create: {
      email: "admin@lioristudio.com",
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
      nickname: "Liori Admin",
      phone: "+63 000 000 0000",
      country: Country.PHILIPPINES,
      addressLine1: "Liori Studio Office"
    }
  });

  const currencySettings = [
    {
      currency: "PHP",
      country: Country.PHILIPPINES,
      cnyToLocalRate: 78000,
      shippingFeeCny: 3000
    },
    {
      currency: "MYR",
      country: Country.MALAYSIA,
      cnyToLocalRate: 6500,
      shippingFeeCny: 3500
    },
    {
      currency: "USD",
      country: Country.OTHER,
      cnyToLocalRate: 1400,
      shippingFeeCny: 5000
    }
  ];

  for (const setting of currencySettings) {
    const existing = await prisma.currencySetting.findUnique({
      where: { currency: setting.currency }
    });

    if (!existing) {
      await prisma.currencySetting.create({ data: setting });
    }
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
