/* eslint-disable @typescript-eslint/no-unsafe-assignment */
// The runtime global import ships no types; this exposes the global Temporal namespace.
/// <reference types="temporal-polyfill/types/global" />
import 'temporal-polyfill/full/global';
import Postgres from '@prisma/orm-postgres/runtime';
import type { Contract } from './contract.d';
import contractJson from './contract.json' with { type: 'json' };

const connectionUrl = process.env['DATABASE_URL'] || '';

export const db = new Postgres<Contract>({
  contract: contractJson,
  url: connectionUrl,
});
