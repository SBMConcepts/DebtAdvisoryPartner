import { config } from 'dotenv';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Correct imports:
import { definePrismaConfig } from 'prisma/config'; // root wrapper
import { defineConfig as ormConfig } from '@prisma/orm-postgres/config'; // orm section helper
import { defineConfig as composerConfig } from '@prisma/composer/config'; // composer section helper
import { nodeBuild } from '@prisma/composer/node/control';
import {
  prismaCloud,
  prismaState,
} from '@prisma/composer-prisma-cloud/control';

const environmentDirectory = dirname(fileURLToPath(import.meta.url));

config({ path: resolve(environmentDirectory, '.env') });

export default definePrismaConfig({
  composer: composerConfig({
    extensions: [prismaCloud(), nodeBuild()],
    state: prismaState(),
  }),
  orm: ormConfig({
    contract: resolve(environmentDirectory, 'src/prisma/schema.prisma'),
    db: {
      connection: process.env['DATABASE_URL']!,
    },
    migrations: {
      dir: resolve(environmentDirectory, 'src/prisma/migrations'),
    },
  }),
});
