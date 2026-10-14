# Workspace Authentication

## Implemented

- Google OIDC authorization-code flow with S256 PKCE, nonce, signature verification, and a browser-bound, consumed-once login transaction.
- Workspace `hd` and verified-email checks. Identity is keyed by Google `sub`, never automatically linked by email.
- First login creates a `CONTRIBUTOR`. Existing roles remain unchanged. Accounts with `disabledAt` set cannot log in or use sessions.
- Eight-hour absolute sessions with hashed bearer tokens in PostgreSQL. Login replaces the current browser session; logout revokes it. Production cookies are host-only, HttpOnly, Secure, SameSite=Lax.
- Guarded article creation, author-scoped submission reads, submit/review/publish endpoints. Review and publication retain the existing EDITOR/ADMIN permissions.
- Google sign-in at `/auth`, backend-verified portal access, editor-only review navigation/page checks, and logout.

## Configuration

Rotate any database or OAuth secrets previously shared in chat before deploying. Keep environment files out of Git. No credentials were copied into this document.

Set these on the Nest deployment (server `.env.local` takes precedence over `.env` for local development):

```dotenv
GOOGLE_CLIENT_ID=your-web-client-id
GOOGLE_CLIENT_SECRET=your-private-client-secret
GOOGLE_REDIRECT_URI=https://www.dawn-analytics.com/api/auth/google/callback
GOOGLE_WORKSPACE_DOMAIN=dawn-analytics.com
PUBLIC_ORIGIN=https://www.dawn-analytics.com
PORT=3002
DATABASE_URL=your-postgresql-connection
```

Set `AUTH_API_ORIGIN` on the Next.js deployment to the reachable HTTPS Nest origin, without `/api`. The portal server calls `/auth/me` there, forwarding only the session cookie. This setting is server-only: do not prefix it with `NEXT_PUBLIC_`. If the backend requires a gateway credential, integrate it in this server-only call before deployment.

Set `API_ORIGIN` on the Cloudflare proxy Worker to that same backend origin. Do not point either setting at the frontend website: doing so can loop requests. Preserve all Set-Cookie headers, bodies, query strings, and redirect responses. Strip `/api` when forwarding to Nest. Route `www.dawn-analytics.com/api/*` to the proxy and bypass caching. Protect the origin using your hosting provider/network controls; do not blindly trust client-supplied forwarding headers.

Local development can use Next at `http://localhost:3001` and Nest at `http://localhost:3002`:

```dotenv
# Nest local overrides
PUBLIC_ORIGIN=http://localhost:3001
GOOGLE_REDIRECT_URI=http://localhost:3001/api/auth/google/callback
# Next local environment
AUTH_API_ORIGIN=http://localhost:3002
```

Register this exact callback on a separate development Google OAuth client. Development-only Next rewrites proxy `/api/*` to Nest. Non-production localhost uses separate `dawn-dev-*` cookie names; production requires HTTPS. Choose free ports if these are already occupied.

## Database Migration Blocker

The contract and generated artifacts include `AuthSession`, `OAuthLogin`, optional `passwordHash`, `User.disabledAt`, and the CONTRIBUTOR default. No database mutation has been performed.

Offline planning failed with `MIGRATION.HASH_NOT_IN_GRAPH`: the existing `db` ref points at editorial snapshot `811b60434e66e94673734b0f1d5bcdd37370af8bc39e5814e7d346451fff86b5`, which is not a node in the migration graph. The repository currently contains only the initial migration package. Reconcile the editorial baseline/history with the database owner before planning this delta. Do not reset the database, move the ref arbitrarily, or apply a baseline on top of existing tables.

After history is reconciled, generate and review a migration that adds the two auth tables, nullable `disabledAt`, relaxes the password column, and changes the default role without changing existing role values. Apply first to disposable PostgreSQL and verify rollback/locking behavior. Shared/production application of the reviewed migration requires explicit approval.

## Endpoint Contract

Public login endpoints: `GET /auth/google/start?returnTo=/portal`, `GET /auth/google/callback`.

Session endpoints: `GET /auth/me`, `POST /auth/logout`.

Editorial endpoints: `GET /editorial/submissions`, `GET /editorial/submissions/:id`, `POST /editorial/articles`, `POST /editorial/submissions/:id/submit`, `GET /editorial/review-queue`, `POST /editorial/submissions/:id/review`, `POST /editorial/submissions/:id/publish`.

Browser paths include `/api` before these paths. Authenticated writes require an exact PUBLIC_ORIGIN Origin header and application/json. DTO validation rejects unknown actor/role fields. Controllers get identity only from the session guard. Expired/absent sessions return 401; unauthorized roles/ownership return 403.

## Verification And Remaining Work

The initial 13 isolated auth tests passed. The expanded HTTP/ownership suite and client rerun were skipped at the user's request; do not treat them as verified. No live Google callback or database integration has been tested.

```powershell
npm test --workspace server -- --runInBand auth editorial
npm test --workspace client -- --runInBand portal-auth.spec.tsx
npm run typecheck --workspace server
npm run typecheck --workspace client
```

Before production: apply the reviewed migration; rotate secrets; deploy the actual API proxy; test managed/unmanaged accounts and callback replay; verify cookie flags, expiry, role changes, disabled accounts, logout, and ownership using real HTTP requests. Use disposable PostgreSQL and mocked Google for integration tests. Test desktop/mobile and accessibility with Playwright/axe.

Add per-origin/user rate limits for OAuth start/callback and operational monitoring that excludes tokens, cookies, callback query strings, and secrets. Schedule removal of expired login/session records after the chosen audit retention window. Workspace suspension does not automatically revoke application sessions: disable the local account/revoke its sessions through an approved offboarding process. Administrative role assignment/bootstrap remains an operator-managed task, not a browser self-service feature.

Resource staging/upload promotion endpoints intentionally remain closed until storage ownership and file validation can be enforced. Existing article/resource editor saving UI is not wired to these endpoints yet. This change establishes sign-in and authorization, not a complete publishing/storage integration.
