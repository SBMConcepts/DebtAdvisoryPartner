import { config } from 'dotenv';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { definePrismaConfig } from 'prisma/config';
import { defineConfig } from '@prisma/orm-postgres/config';

const environmentDirectory = dirname(fileURLToPath(import.meta.url));

config({ path: resolve(environmentDirectory, '.env.local') });
config({ path: resolve(environmentDirectory, '.env') });

export default definePrismaConfig({
  orm: defineConfig({
    contract: 'src/prisma/contract.prisma',
    db: {
      connection: process.env['DATABASE_URL'],
    },
    migrations: {
      dir: 'src/prisma/migrations',
    },
  }),
});
