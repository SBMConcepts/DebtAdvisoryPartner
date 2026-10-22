import { config } from 'dotenv';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { definePrismaConfig } from 'prisma/config';
import { defineConfig as defineComposerConfig } from '@prisma/composer/config';
import {
  prismaCloud,
  prismaState,
} from '@prisma/composer-prisma-cloud/control';
import { defineConfig } from '@prisma/orm-postgres/config';

const environmentDirectory = dirname(fileURLToPath(import.meta.url));

config({ path: resolve(environmentDirectory, '.env.local') });
config({ path: resolve(environmentDirectory, '.env.prod') });
config({ path: resolve(environmentDirectory, '.env') });

export default definePrismaConfig({
  composer: defineComposerConfig({
    extensions: [prismaCloud()],
    state: prismaState(),
  }),
  orm: defineConfig({
    contract: resolve(environmentDirectory, 'src/prisma/contract.prisma'),
    db: {
      connection: process.env['DATABASE_URL'],
    },
    migrations: {
      dir: resolve(environmentDirectory, 'src/prisma/migrations'),
    },
  }),
});
