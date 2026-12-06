# Client Directory

## Dawn Analytics Platform - Client

This directory contains the frontend application for Dawn Analytics Platform, built with **Next.js 16 (App Router)**, **React 19** and **Tailwind CSS v4**, and deployed to **Cloudflare Workers** via OpenNext.

## ✨ Features

- **Public Marketing & Content:** SEO-friendly pages (metadata, JSON-LD, `robots.ts`, `sitemap.ts`), blog articles, policy pages, and a resource library built with Next.js Server Components.
- **Interactive Debt Tool:** Client-side React components under `/tools` that model Avalanche, Snowball and Consolidation payoff strategies month by month, with `recharts` visualisations, an amortisation table, affordability panel and progress timeline. All calculations run on-device.
- **Contributor Portal:** Protected `/portal` routes (article editor, resource upload, review queue) gated by a server-only auth check (`lib/auth.ts`) that verifies the session cookie against the NestJS `/auth/me` endpoint and enforces `ADMIN` / `EDITOR` / `CONTRIBUTOR` roles.
- **Modern UI/UX:** Styled using Tailwind CSS v4 with a custom-built light theme and semantic colour mapping (Primary, Accent, Surface), plus per-route CSS files.
- **Responsive Design:** Fully responsive layouts tailored for mobile-first users in South Africa.

## 📂 Folder Structure

There is no `src/` directory; the `@/` alias maps to the `client/` root.

```bash
client/
├── app/                   # Next.js App Router (layouts, pages, globals.css, robots.ts, sitemap.ts)
│   ├── (auth)/            # login/ and register/ routes
│   ├── (dashboard)/       # Protected routes
│   │   ├── portal/        # Contributor portal (article/, resource/, review/, layout, nav, logout)
│   │   ├── consumer/      # Reserved
│   │   └── counsellor/    # Reserved
│   └── (public)/          # Home sections, about, auth, blog, calculators, faq, library, policy, tools…
├── components/            # Site header/footer and tool/ (debt-input-table, strategy-cards, charts…)
├── hooks/                 # use-debt-simulation.ts
├── lib/                   # api.ts (portal fetch wrapper), auth.ts (server-only session check),
│                          # content.ts, article-images.ts, debt.ts (payoff engine), utils.ts (cn)
├── shared/                # Framework-agnostic debt engine shared with the server
│                          # (types, validation, engine, optimisation, formatZAR)
├── store/                 # Reserved for client state
├── types/                 # Reserved for shared TS types
├── test/                  # Jest + Testing Library specs and setup.ts
├── public/                # Static assets and Cloudflare _headers
├── next.config.ts         # Next.js configuration
├── open-next.config.ts    # OpenNext Cloudflare adapter config
├── wrangler.jsonc         # Cloudflare Worker config (dawn-analytics-platform-web)
└── jest.config.cjs        # Jest, jsdom, @/ module mapper
```

## 🎨 Theming

We use **Tailwind CSS v4** with a strict Light Theme tailored to the Dawn Analytics Platform brand. All custom colours (Primary, Accent) and system mappings (Background, Surface, Border) are defined directly within `app/globals.css` using the `@theme inline` block. Route-specific styles live in co-located `.css` files that import `globals.css`.

## 🔐 Authentication

- Portal pages call `requirePortalUser(roles?)` from `lib/auth.ts` on the server. It reads the `__Host-dawn-session` cookie (or `dawn-dev-session` in development), forwards it to `${AUTH_API_ORIGIN}/auth/me`, and redirects to `/auth` when unauthenticated or to `/portal` when the role is insufficient.
- The public sign-in route is `/auth`. External Google accounts can register only through a one-time, admin-issued invitation. Invitation URLs place the token in a fragment; the page removes it from the address bar and posts it to the API without persisting it.
- `/portal/invitations` is ADMIN-only. Invitations grant CONTRIBUTOR only. Editor/admin role assignments remain operator-managed.
- Article drafts persist through the Nest editorial API, can be reopened at `/portal/article?id=<submission-id>`, and are revision checked. Submission saves current content before moving to review.
- `AUTH_API_ORIGIN` must use HTTPS except for `localhost` in development.
- Client components call the API through `portalApi()` in `lib/api.ts`, which only allows `/api/*` paths, sends same-origin credentials and raises `SessionExpiredError` on 401.
- `app/api/[...path]/route.ts` handles `/api/*` in development and production. When `AUTH_API_ORIGIN` is set, it proxies to Nest and preserves OAuth redirects and session cookies without caching; the local mock handler is used only when no origin is configured outside production.
- Missing or unsafe backend origins fail closed in production.
- The local Worker preview reads `client/.dev.vars`; copy `.dev.vars.example` to `.dev.vars` for a local preview. The production Nest origin is not in this repository and must be configured for each Cloudflare environment before deployment.
- The mock portal API and standalone session decoder are development-only fallbacks. Production API routes return 503 when `AUTH_API_ORIGIN` is absent, and protected pages fail closed.

## 🚀 Development Setup

1. **Install dependencies** (from the repository root, since `@dawn/financial-domain` is a workspace package):

   ```bash
   npm install
   ```

2. **Configure local environment:** copy the non-secret templates to ignored `.env.local` files and fill Google/database values only in the server-local file. Do not commit secrets.

   ```powershell
   Copy-Item server/.env.example server/.env.local
   Copy-Item client/.env.example client/.env.local
   Copy-Item client/.dev.vars.example client/.dev.vars
   ```

   `.dev.vars` is for the local Cloudflare Worker preview; the `.env.local` files are for Next.js and Nest development. These templates use Next.js on port 3001 and Nest on port 3002; register that exact callback on a separate development Google OAuth client and use a disposable/local database. Database schema setup is blocked until the Prisma migration history is reconciled; see [production rollout](../server/production-rollout.md).

3. **Run the dev server:**

   ```bash
   npm run dev
   ```

## 🧪 Scripts

| Script                  | Purpose                                                                |
| ----------------------- | ---------------------------------------------------------------------- |
| `npm run dev`           | Start Next.js dev server                                               |
| `npm run build`         | Build the Next.js app and adapt it for Cloudflare Workers via OpenNext |
| `npm run start`         | Serve the production build                                             |
| `npm run lint`          | ESLint                                                                 |
| `npm run typecheck`     | `tsc --noEmit`                                                         |
| `npm test`              | Client Jest tests                                                     |
| `npm run preview`       | Build with OpenNext and preview the Worker locally                     |
| `npm run deploy`        | Build with OpenNext and deploy the Worker immediately                  |
| `npm run upload`        | Upload a new Worker version without serving it (gradual rollout)       |
| `npm run cf-typegen`    | Generate `CloudflareEnv` types from `wrangler.jsonc`                   |

## ☁️ Deployment

The app is deployed to Cloudflare Workers using `@opennextjs/cloudflare`. `wrangler.jsonc` defines the Worker (`dawn-analytics-platform-web`), the `ASSETS` binding, and a `WORKER_SELF_REFERENCE` service binding for caching. Build and deploy from this client package (or use the forwarding scripts in `dawn-analytics-platform-web`); the Worker entry point and assets are generated under `client/.open-next/`. Static `_next/static/*` assets are served with immutable cache headers via `public/_headers`.

Wrangler deployment authentication is separate from Worker runtime configuration. `wrangler.jsonc` sets the target account and deployment bindings; it must not contain API tokens, database credentials, or other app secrets. For CI, provide a valid, account-scoped Cloudflare API token through the `CLOUDFLARE_API_TOKEN` environment variable or the CI secret store. The token must have permission to edit Workers Scripts and read account settings. For local development, authenticate with `npx wrangler login` from `client`. Never commit deploy tokens or Worker secrets. Store app runtime secrets in Cloudflare Worker Secrets, not in `vars`. Credentials previously committed must be rotated; removing them from this file does not remove them from Git history.

Set the server-only `AUTH_API_ORIGIN` runtime setting to the actual reachable HTTPS Nest origin, without `/api`, a path, query, credentials, or fragment. Obtain this host from the API operator; it is not defined in this repository. Configure it for each Cloudflare environment outside the committed Wrangler config, and verify it remains configured after any Wrangler deployment. Never point it at the public website or frontend Worker. No separate proxy Worker or `API_ORIGIN` variable is needed. Do not deploy until the correct Nest origin is available; with no origin, production portal requests fail closed. Contributors use `/auth` and `/portal`; editors/admins additionally access `/portal/review`; admins manage invitations at `/portal/invitations`.

See [Workspace authentication setup](../server/authentication.md#google-workspace-and-cloudflare-setup) for Google Workspace verification, OAuth callback registration, Cloudflare configuration, and role provisioning. See the [production rollout runbook](../server/production-rollout.md) for stop-ship gates, Docker targets, staging acceptance and production/rollback steps. Deployment and external account configuration must be completed by an authorized operator.
