# Dawn Analytics Platform Client

This directory contains the full application: Next.js 16 App Router, React 19, and Tailwind CSS v4. OpenNext deploys the application to Cloudflare Workers.

## Application Areas

- Public marketing pages, financial education, policy content, and article listings.
- Client-side debt calculators and visualizations.
- Contributor portal with Google sign-in, invitation management, article drafts, and editorial review.
- API route handlers under `app/api/[...path]/route.ts`; backend services live in `lib/server/`.

The API is part of the Next.js application; there is no NestJS or separate API service. Browser code uses same-origin `/api/*` requests. OAuth secrets and database access remain server-only.

## Local Development

From the repository root:

```powershell
npm ci
docker compose up -d db
Copy-Item client/.env.example client/.env.local
npm run dev
```

Set local PostgreSQL and OAuth values in `client/.env.local`; do not commit populated environment files. The local `DATABASE_RUNTIME=node` configuration uses `DATABASE_URL`. Do not point local development at production.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Next.js on port 3000 |
| `npm run build` | Build Next.js for Node.js (`standalone`) |
| `npm run build:cf` | Build and adapt Next.js for Cloudflare Workers |
| `npm run start --workspace client` | Run the Node.js production build |
| `npm test` | Run client and API tests |
| `npm run typecheck` | Type-check the application |
| `npm run lint` | Lint the application |
| `npm run preview:cf --workspace client` | Build and preview the Worker locally |
| `npm run deploy:cf` | Build and deploy the Worker; requires separate operator approval |

## Cloudflare Runtime

Worker database requests use a per-request Prisma PostgreSQL connection through the Hyperdrive binding named `DATABASE` (or a `DATABASE_URL` Worker secret). The Wrangler config sets `DATABASE_RUNTIME=hyperdrive`; add your `hyperdrive` binding ID (or `DATABASE_URL` secret) and runtime secrets in Cloudflare Workers before enabling production traffic.

See [API and database deployment notes](./docs/api-deployment.md) for the required Worker configuration, endpoint contracts, migration blocker, and rollout gates.
