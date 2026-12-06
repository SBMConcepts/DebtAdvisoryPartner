# Next.js API and database deployment

## Runtime and configuration

The website and API run together in the Next.js App Router application on the `dawn-analytics-platform-web` Cloudflare Worker. Do not add a separate API service or move server credentials into browser code.

The PostgreSQL contract and migration assets live under `client/prisma/`. Worker requests create a Prisma serverless client connection for that request and close it when the request completes. They use the Cloudflare Hyperdrive binding named `DATABASE`; the client does not create a module-level pool.

The committed Wrangler config sets only the non-secret `DATABASE_RUNTIME=hyperdrive` selector. It intentionally does not contain a Hyperdrive ID or credentials. Before deploying:

1. The database/Cloudflare operator must provision or identify the Hyperdrive resource for the approved PostgreSQL database.
2. Add its provider-issued ID as the `DATABASE` Hyperdrive binding in the appropriate Wrangler/Worker environment and regenerate Worker types.
3. Configure `PUBLIC_ORIGIN`, `GOOGLE_REDIRECT_URI`, `GOOGLE_WORKSPACE_DOMAIN`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `PAYSTACK_CALLBACK_URL`, and `PAYSTACK_SECRET_KEY` in the appropriate Worker environment. Keep secrets in Worker Secrets; do not commit values or put secrets in `vars`.
4. Verify the callback is exactly `${PUBLIC_ORIGIN}/api/auth/google/callback`, the origins match, and cookie settings use HTTPS in staging/production.

Local Next.js development and the optional Node container use `DATABASE_RUNTIME=node` and `DATABASE_URL`. Configure local values in `client/.env.local`; the checked-in `.env.example` contains placeholders only. A local Worker preview requires an approved local/preview Hyperdrive binding and database. Do not substitute a production URL.

## API routes

The browser calls same-origin paths under `/api`. The route handler retains the existing HTTP methods/status conventions and server-side validation:

- Authentication: `GET /auth/google/start`, `GET /auth/google/callback`, `POST /auth/google/start-invited`, `GET /auth/me`, `POST /auth/logout`.
- Invitations: `GET /auth/invitations`, `POST /auth/invitations`, `POST /auth/invitations/:id/revoke` (ADMIN only).
- Editorial: `GET /editorial/articles`, `POST /editorial/articles`, `GET /editorial/workspace`, `GET /editorial/submissions`, `GET /editorial/submissions/:id`, `PATCH /editorial/submissions/:id`, `POST /editorial/submissions/:id/submit`, `GET /editorial/review-queue`, `POST /editorial/submissions/:id/review`, and `POST /editorial/submissions/:id/publish`.
- Payments: `POST /payments/paystack/checkout`, `GET /payments/paystack/transactions/:reference`, and `POST /payments/paystack/webhook`.
- Calculator and liveness: `POST /calculators/consolidation` and `GET /health`.

Authenticated writes require the exact configured `Origin`, JSON content type, a valid session, and the appropriate role/ownership. Session cookies are HttpOnly and SameSite=Lax; HTTPS deployments use Secure host-only cookies. OAuth uses state, nonce, PKCE, a browser-bound login cookie, and one-time transaction consumption. Session tokens are hashed in PostgreSQL. Paystack webhooks are verified against the raw request body before settlement. Responses containing user/session data are not cached.

OAuth rate limiting is currently an in-memory per-isolate limit. It does not provide a reliable global limit across Worker isolates; configure and verify a shared Cloudflare edge limit before inviting users at scale. Resource upload/storage endpoints are not implemented.

## Database rollout blocker

The last recorded read-only migration status was `MIGRATION.MARKER_NOT_IN_HISTORY`: the configured database marker began with `a38b73fa47e8`, while the checked-in migration history had no edge from the initial migration ending at `91e42b5...` to that marker. A snapshot is not proof of the live schema or migration ledger.

The database owner must verify the live schema and ledger, restore the legitimate migration history, and review a migration against a disposable PostgreSQL database. Do not reset, sign a marker, update production data, run schema changes, or point migration refs arbitrarily. No database migration or production deployment was performed as part of this code migration.

## Verification and release gates

Run the repository checks:

```powershell
npm test
npm run typecheck
npm run lint
npm run build
```

Before rollout, configure the Hyperdrive binding and secrets, reconcile the migration history, validate the Worker preview against a non-production database, run real HTTP acceptance tests for OIDC/session/invitation/editorial/payment behavior, verify shared rate limiting and redacted logs, and obtain the relevant database and deployment approvals. Build/type checks alone do not prove live DB, Google OAuth, or Paystack integration.
