// The runtime global import ships no types; this exposes the global Temporal namespace.
/// <reference types="temporal-polyfill/types/global" />
import { config } from 'dotenv';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import 'temporal-polyfill/full/global';
import postgres from '@prisma/orm-postgres/runtime';
import type { Contract } from './contract.d';
import contractJson from './contract.json' with { type: 'json' };

const environmentDirectory = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../..',
);

config({ path: resolve(environmentDirectory, '.env.prod') });
config({ path: resolve(environmentDirectory, '.env.local') });
config({ path: resolve(environmentDirectory, '.env') });

const connectionUrl =
  process.env['DATABASE_URL'] ||
  'postgresql://postgres:postgres@localhost:5432/debt_advisory';

export const db = postgres<Contract>({
  contractJson,
  url: connectionUrl,
});
