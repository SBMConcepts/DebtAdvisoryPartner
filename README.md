# Dawn Analytics Platform

Dawn Analytics Platform is a Next.js application for South African households to understand and manage debt. It includes public financial education, client-side debt calculators, and a contributor/editor portal.

## Architecture

- **Next.js 16 App Router** in `client/` serves the website and API route handlers.
- **Cloudflare Workers** hosts the Next.js application through OpenNext.
- **PostgreSQL** stores accounts, sessions, invitations, editorial submissions, audit events, and payments. The Cloudflare Worker connects through a Hyperdrive binding.
- `packages/financial-domain/` contains framework-independent calculation logic.

There is no separate API server. Authenticated API logic and server-rendered portal authorization run in the Next.js application; secrets and database access stay on the server.

## Local Development

Requirements: Node.js 22–24, npm, and Docker (for the local PostgreSQL service).

```powershell
npm ci
docker compose up -d db
Copy-Item client/.env.example client/.env.local
npm run dev
```

Set the local `DATABASE_URL` and OAuth values in `client/.env.local`. Never use a production database for local development. The schema migration history must be reconciled before initializing a database; see [API and database deployment notes](client/docs/api-deployment.md).

## Quality Checks

```powershell
npm test
npm run typecheck
npm run lint
npm run build
```

The Cloudflare Worker cannot serve database-backed routes until the authorized operator configures its `DATABASE` Hyperdrive binding and runtime secrets. Production database changes and deployments require separate approval.
