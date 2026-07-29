import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

declare global {
  var __prisma: PrismaClient | undefined;
}

function createAdapter() {
  return new PrismaPg({
    connectionString: process.env.DATABASE_URL,
    // Fail fast when the local Postgres container is not running. The UI can
    // then use its dashboard fallback instead of waiting on pg's long default.
    connectionTimeoutMillis: 1_500,
    idleTimeoutMillis: 10_000,
  });
}

export const prisma = globalThis.__prisma ?? new PrismaClient({ adapter: createAdapter() });

if (process.env.NODE_ENV !== "production") {
  globalThis.__prisma = prisma;
}
