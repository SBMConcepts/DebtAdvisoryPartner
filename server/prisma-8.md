# Prisma Client Setup

This server uses Prisma Client 7 with PostgreSQL through the `@prisma/adapter-pg` driver adapter. It does not use the Prisma ORM contract runtime.

## Packages

The Prisma packages in `package.json` are intentionally aligned on the same major and minor version:

- `prisma` - CLI, schema validation, client generation, and migrations
- `@prisma/client` - generated type-safe query client
- `@prisma/adapter-pg` and `pg` - direct PostgreSQL driver adapter used by the Nest application

## Files

| File                       | Purpose                                                                  |
| -------------------------- | ------------------------------------------------------------------------ |
| `src/prisma/schema.prisma` | Source of truth for models, enums, and the Prisma Client generator.      |
| `prisma.config.ts`         | Points the CLI to the schema and supplies `DATABASE_URL` for migrations. |
| `src/generated/prisma/`    | Generated Prisma Client code. Regenerate it; do not edit it manually.    |
| `src/prisma/db.ts`         | Runtime Prisma Client configured with the PostgreSQL adapter.            |
| `src/prisma/migrations/`   | Prisma Migrate history. Created when the first migration is made.        |

## Connection Configuration

Create `server/.env` locally. Do not commit it or log its value.

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE?sslmode=require"
```

`prisma.config.ts` uses this URL for schema commands and migrations. The application uses the same URL through `PrismaPg` in `src/prisma/db.ts`.

The current cloud endpoint is a PostgreSQL connection URL, so the application uses a driver adapter. Do not configure `accelerateUrl` unless the connection string uses the `prisma://` protocol.

## Application Client

Use the exported client from `src/prisma/db.ts`:

```ts
import { db } from './prisma/db.js';

const users = await db.user.findMany();
```

The client is generated from `src/prisma/schema.prisma` and connects through `@prisma/adapter-pg`.

## Commands

Run commands from the repository root so npm resolves the `server` workspace consistently.

```powershell
npm exec --workspace server -- prisma validate --config prisma.config.ts
npm exec --workspace server -- prisma generate --config prisma.config.ts
npm exec --workspace server -- prisma migrate status --config prisma.config.ts
```

Create a migration only for a disposable development database:

```powershell
npm exec --workspace server -- prisma migrate dev --name init --config prisma.config.ts
```

For CI and protected environments, apply reviewed migrations with `migrate deploy`, never `migrate dev`.

```powershell
npm exec --workspace server -- prisma migrate deploy --config prisma.config.ts
```

## Existing Cloud Database

The connected cloud database is reachable but currently has no Prisma Migrate history. Do not create or apply an initial migration against a shared or production database until it has been baselined. Follow Prisma's migration baselining process before adopting Prisma Migrate for existing schema.

`contract:emit`, `contract.json`, and `contract.d.ts` belong to the retired Prisma ORM contract workflow and are not used by this server.
