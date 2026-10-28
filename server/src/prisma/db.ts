import 'dotenv/config';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import type { Contract } from './contract.d';
import contractJson from './contract.json' with { type: 'json' };

export const contract = contractFromJson<Contract>(contractJson);

// Global object to cache the Prisma instance in development
// (prevents hot-reloading from creating too many connections)

// Ensure DATABASE_URL is available
if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is not set in the environment variables.');
}

// Reuse existing instance if available, otherwise create a new one
export const db = postgres({
  contract,

  url: process.env.DATABASE_URL,
});

// Temporary polyfill for your auth.service.ts mock tests
// This provides the nested `orm.public` structure your tests expect
