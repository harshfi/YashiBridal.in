import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  pgPool: pg.Pool | undefined;
};

export function createPrismaClient(connectionString?: string): PrismaClient {
  const url = connectionString ?? process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL environment variable is required to initialize PrismaClient.");
  }

  // Always reuse a single pg.Pool per process (in both development and production)
  // so serverless functions on Vercel/Amplify/Lambda stay within Neon connection limits
  // and allow idle connections to exit so Neon computes can scale to zero.
  const shouldCacheGlobal = !connectionString;
  const maxConnections = Number(
    process.env.DB_POOL_MAX || (process.env.NODE_ENV === "production" ? 3 : 10)
  );
  const pool =
    (shouldCacheGlobal ? globalForPrisma.pgPool : undefined) ??
    new pg.Pool({
      connectionString: url,
      max: Number.isFinite(maxConnections) && maxConnections > 0 ? maxConnections : 3,
      idleTimeoutMillis: 15_000,
      connectionTimeoutMillis: 10_000,
      allowExitOnIdle: true,
    });

  if (shouldCacheGlobal) {
    globalForPrisma.pgPool = pool;
  }

  const adapter = new PrismaPg(pool);
  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

function getOrCreatePrismaClient(): PrismaClient {
  if (globalForPrisma.prisma) return globalForPrisma.prisma;
  const instance = createPrismaClient();
  globalForPrisma.prisma = instance;
  return instance;
}

export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop, receiver) {
    const client = getOrCreatePrismaClient();
    const value = Reflect.get(client, prop, receiver);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
