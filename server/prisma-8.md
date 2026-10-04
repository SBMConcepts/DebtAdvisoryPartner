# Prisma ORM 8 RC

This server uses the Prisma ORM 8 release-candidate contract workflow with PostgreSQL. It no longer uses Prisma Client, `@prisma/client`, `@prisma/adapter-pg`, `schema.prisma`, or `prisma generate`.

## Package Pairing

The RC packages must remain compatible with the ORM toolchain bundled by the Prisma CLI:

- `prisma@^8.0.0-rc.15` is the CLI.
- `@prisma/orm-postgres@8.0.0-rc.11` is the Postgres runtime. It is pinned exactly because a caret range resolves incompatible later prereleases.
- `temporal-polyfill@^1.0.5` provides `Temporal` on the project's Node 24 runtime.
- `pg` is used internally by the Postgres runtime.

`@prisma/orm-postgres` and `temporal-polyfill` are runtime dependencies. The CLI stays in `devDependencies`.

## Contract Layout

| File                         | Purpose                                                                                                           |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `prisma.config.ts`           | Loads `.env.local` before `.env`, then configures the ORM contract, database connection, and migration directory. |
| `src/prisma/contract.prisma` | Canonical data contract: models, relations, enum values, and constraints.                                         |
| `src/prisma/contract.json`   | Generated Contract IR consumed by the runtime and CLI. Do not edit manually.                                      |
| `src/prisma/contract.d.ts`   | Generated contract types. Do not edit manually.                                                                   |
| `src/prisma/db.ts`           | Module-level Postgres runtime client.                                                                             |
| `src/prisma/migrations/`     | Reviewed migration plans when the project starts managing schema changes.                                         |

The Prisma Client schema and generated client were deliberately retired. Edit `contract.prisma`, then emit the artifacts.

## Runtime

`src/prisma/db.ts` creates a lazy, module-level client:

```ts
import 'temporal-polyfill/full/global';
import postgres from '@prisma/orm-postgres/runtime';
import type { Contract } from './contract.d';
import contractJson from './contract.json' with { type: 'json' };

export const db = postgres<Contract>({
  contractJson,
  url: process.env['DATABASE_URL']!,
});
```

Use the ORM query surface, for example `db.orm.public.User.all()`. Do not call `db.close()` in HTTP handlers; it owns a connection pool for the process lifetime. Short-lived scripts should call `await db.close()` when finished.

The contract uses `temporal.createdAt()` and `temporal.updatedAt()` presets. Node 24 does not provide `globalThis.Temporal`, so `db.ts` must load `temporal-polyfill/full/global` before the Prisma runtime.

## Connection Configuration

Use `server/.env` for cloud configuration and `server/.env.local` for the Docker database. Both files are ignored by Git; `.env.local` takes precedence when present.

Cloud configuration:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE?sslmode=require"
```

The current cloud connection is a direct PostgreSQL URL. It is passed to the Postgres runtime as `url`; it is not a `prisma://` Accelerate URL.

## Local PostgreSQL

`compose.yaml` runs PostgreSQL 17 on `localhost:5433`. The local URL in `.env.local` is isolated from the cloud URL in `.env`.

```powershell
npm run db:local:up --workspace server
npm run db:local:migrate --workspace server
npm run db:local:verify --workspace server
```

Use `npm run db:local:down --workspace server` to stop the container. `npm run db:local:reset --workspace server` removes the local Docker volume and all local development data before starting a fresh database.

## Commands

Run these from the repository root:

```powershell
npm run contract:emit --workspace server
npm run build --workspace server
npm exec --workspace server -- prisma contract format
npm exec --workspace server -- prisma db verify
npm exec --workspace server -- prisma migration status
npm exec --workspace server -- prisma migration plan
```

`npm run build --workspace server` emits `contract.json` and `contract.d.ts` before compiling. `contract emit`, formatting, build, and migration planning do not apply schema changes.

## Cloud Database Safety

Do not run a schema-mutating command against the cloud database without reviewing the generated plan and obtaining explicit approval. In particular, do not run `prisma db init`, `prisma db sign`, or migration apply commands on a shared or production database by default.

For a non-mutating preview of additive initialization, use:

```powershell
npm exec --workspace server -- prisma db init --dry-run
```

Use `prisma db verify` to inspect whether the emitted contract matches the connected database. It is read-only, but it does connect to the configured database.
