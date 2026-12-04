import 'dotenv/config';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import contractJson from './schema.json' with { type: 'json' };
export const contract = contractFromJson(contractJson);
if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not set in the environment variables.');
}
export const db = postgres({
    contract,
    url: process.env.DATABASE_URL,
});
//# sourceMappingURL=db.js.map