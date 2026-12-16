import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

export { Prisma } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
const isProduction = process.env.NODE_ENV === "production";
const configuredPoolMax = Number.parseInt(
  process.env.DATABASE_POOL_MAX ?? (isProduction ? "1" : "2"),
  10,
);
const maximumPoolSize = isProduction ? 1 : 10;
const poolMax =
  Number.isInteger(configuredPoolMax) &&
  configuredPoolMax > 0 &&
  configuredPoolMax <= maximumPoolSize
    ? configuredPoolMax
    : maximumPoolSize;

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter: new PrismaPg({
      connectionString: process.env.DATABASE_URL,
      max: poolMax,
      idleTimeoutMillis: 5_000,
      connectionTimeoutMillis: 10_000,
    }),
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
