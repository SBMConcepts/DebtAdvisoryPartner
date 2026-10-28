// server/src/prisma/db.ts
import { PrismaClient } from '@prisma/client/edge'; // Use /edge for Cloudflare Workers
import { withAccelerate } from '@prisma/extension-accelerate';

// Global object to cache the Prisma instance in development
// (prevents hot-reloading from creating too many connections)
const globalForPrisma = global as unknown as {
  prisma: ReturnType<typeof createPrismaClient> | undefined;
};

// Ensure DATABASE_URL is available
if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is not set in the environment variables.');
}

function createPrismaClient() {
  return new PrismaClient({
    // Optional: Log queries during development for debugging
    log:
      process.env.NODE_ENV === 'development'
        ? ['query', 'error', 'warn']
        : ['error'],
  }).$extends(withAccelerate());
}

// Reuse existing instance if available, otherwise create a new one
export const db = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = db;
}

// Temporary polyfill for your auth.service.ts mock tests
// This provides the nested `orm.public` structure your tests expect
export const dbPolyfill = {
  ...db,
  orm: {
    public: db,
  },
  transaction: async (callback: (tx: any) => Promise<any>) => {
    return db.$transaction(async (prismaTx) => {
      const txWithOrm = {
        ...prismaTx,
        orm: {
          public: prismaTx,
        },
      };
      return callback(txWithOrm);
    });
  },
};
