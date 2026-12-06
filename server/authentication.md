# Contributor Authentication

## Invitations And Article Drafts

- The footer entry **Editor / Contributor login** opens `/auth`. Workspace staff retain first-sign-in contributor provisioning. External Google accounts must first accept an administrator-created invitation.
- Administrators use `/portal/invitations` to create, copy, and revoke links. Invitations grant only CONTRIBUTOR; editor/admin assignments remain operator-managed. Share links through a trusted channel. There is no automated email delivery or public registration.
- Each email has one invitation record. Pending links expire after seven days. Expired/revoked invitations can be reissued with a new token; old links and previously started OAuth transactions cannot accept the replacement. Accepted accounts do not expire when the acceptance window closes.
- Only a hash of the token is stored. The full link is returned once at creation. The browser removes its fragment from the URL and submits the token in a JSON POST to `/api/auth/google/start-invited`; do not add analytics or request-body logging to this flow.
- Acceptance checks the verified Google email and consumes the invitation transactionally. Returning external contributors use ordinary Google sign-in without the invitation link. Identity remains keyed by Google subject; email collisions require manual account-linking approval.
- Revocation blocks pending acceptance and accepted external access, revokes invitation-bound sessions, and is checked again on session use. Workspace authorization is persisted on the account separately from invitation provenance, never inferred from an email suffix. Existing sessions without verified provenance must sign in again after this schema change.
- `/portal/article` saves drafts, reopens them through `?id=...`, updates the same record using its revision, and saves current changes before submitting. `/portal` lists the signed-in author's submissions. Conflicting writes return 409; local edits remain in the editor. Reauthentication opens a new tab to preserve text.
- Drafts require the existing valid title, summary and paragraph fields; incomplete/blank drafts are not supported. The server computes reading time and requires at least 200 article-body characters for submission. Only DRAFT and CHANGES_REQUESTED articles are editable by their author.
- Resource upload/storage and review/publishing UI remain outside this implementation. Existing editor/admin review and publication API permissions are unchanged.

### Additional Setup And Release Gates

1. The Google OAuth audience must permit external Google accounts. An Internal-only Workspace consent configuration will reject external contributors before they reach the app. Use approved test users during OAuth testing and review production consent requirements before rollout.
2. Confirm a trusted ADMIN exists through the existing operator process before enabling invitation management.
3. Reconcile the migration graph before generating/applying the invitation migration. The read-only status check on 22 October 2026 reported `MIGRATION.MARKER_NOT_IN_HISTORY`: the configured database marker starts with `a38b73fa47e8`, while the local graph contains only the initial migration. No database updates, signing, reset, or migration application were performed. Do not follow CLI sign/update suggestions without reviewing the actual database/history with its owner.
4. The schema now additionally requires ContributorInvitation, OAuthLogin invitation/token-hash binding, AuthSession workspaceVerified/invitation provenance, and User.workspaceVerified. Emit generated artifacts with `npm run contract:emit --workspace server`. Produce a reviewed migration only after legitimate baseline/history reconciliation, test against disposable PostgreSQL, then obtain separate approval for shared/production application.
5. OAuth start/callback and invitation endpoints have a bounded per-process limit of 30 requests per identity/IP per minute. Multi-instance deployments require an additional shared gateway/edge rate limit. Configure trusted proxy handling deliberately; never trust arbitrary forwarding headers. Logs must exclude cookies, tokens, OAuth queries and invitation POST bodies. Schedule expiry cleanup under the chosen audit-retention policy.
6. Local Next uses the `/api/*` route handler to proxy to `AUTH_API_ORIGIN` when configured; without it, only non-production can use the mock API. Configure a separate development OAuth client matching the exact local callback and origin. Production requires the documented API proxy and HTTPS cookies. A missing API origin fails closed and cannot be resolved by frontend code.

### Added Endpoint Contract

- `GET /auth/invitations`, `POST /auth/invitations` with `{ email }`, and `POST /auth/invitations/:id/revoke`: ADMIN only. Lists never contain invitation tokens. Browser paths start with `/api`.
- `POST /auth/google/start-invited` with `{ token }`: public, strict JSON/Origin checked, returns `{ url }` and sets the existing browser-bound OAuth cookie.
- `PATCH /editorial/submissions/:id`: owner-only editable ARTICLE; accepts article draft fields plus the expected `revision` and rejects actor/status overrides. `POST /editorial/submissions/:id/submit` accepts an optional expected `revision`, used by the portal.

### Implementation Verification (22 October 2026)

Focused mocked server tests cover auth, invitations, HTTP role/DTO boundaries, and article ownership/revisions. Client tests cover the footer, invitation acceptance/admin UI, role-gated access, draft reuse/reopen, submission failures and submission listing. Both workspace typechecks pass. These are not live Google or real-database integration tests; database integration remains blocked by the migration history above.

```powershell
npm test --workspace server -- --runInBand auth invitations editorial
npm test --workspace client -- --runInBand site-footer.spec.tsx portal-auth.spec.tsx portal-invitations.spec.tsx portal-editorial.spec.tsx
npm run typecheck --workspace server
npm run typecheck --workspace client
```

## Implemented

- Google OIDC authorization-code flow with S256 PKCE, nonce, signature verification, and a browser-bound, consumed-once login transaction.
- Workspace `hd` or accepted external invitation authorization, plus verified-email checks. Identity is keyed by Google `sub`, never automatically linked by email.
- First login creates a `CONTRIBUTOR`. Existing roles remain unchanged. Accounts with `disabledAt` set cannot log in or use sessions.
- Eight-hour absolute sessions with hashed bearer tokens in PostgreSQL. Login replaces the current browser session; logout revokes it. Production cookies are host-only, HttpOnly, Secure, SameSite=Lax.
- Guarded article creation, author-scoped submission reads, submit/review/publish endpoints. Review and publication retain the existing EDITOR/ADMIN permissions.
- Google sign-in at `/auth`, backend-verified portal access, editor-only review navigation/page checks, and logout.

## Configuration

Rotate any database or OAuth secrets previously shared in chat before deploying. Keep environment files out of Git. No credentials were copied into this document.

Use [server/.env.local](.env.local) as the local, non-secret template. Set values on the Nest deployment through its secret/configuration manager; never commit a populated environment file:

```dotenv
GOOGLE_CLIENT_ID=<OAuth client ID from the Google Cloud project>
GOOGLE_CLIENT_SECRET=<stored in the Nest host's secret manager>
GOOGLE_REDIRECT_URI=https://www.dawn-analytics.com/api/auth/google/callback
GOOGLE_WORKSPACE_DOMAIN=dawn-analytics.com
PUBLIC_ORIGIN=https://www.dawn-analytics.com
PORT=3000
DATABASE_URL=<PostgreSQL connection string stored in the Nest host's secret manager>
```

Set `AUTH_API_ORIGIN` on the Next.js deployment to the reachable HTTPS Nest origin, without `/api`. The portal server calls `/auth/me` there, forwarding only the session cookie. This setting is server-only: do not prefix it with `NEXT_PUBLIC_`. Keep the environment-specific value out of committed Wrangler config and verify it remains set after deployment. If the backend requires a gateway credential, integrate it in this server-only call before deployment.

The Next.js `app/api/[...path]/route.ts` handler proxies browser `/api/*` requests to `AUTH_API_ORIGIN` in production. It strips `/api`, preserves query strings, request bodies, redirects, and separate Set-Cookie headers, and disables response caching. Invalid or missing origins fail closed in production; the in-memory mock API and standalone session decoder are non-production fallbacks only. No separate API Worker or `API_ORIGIN` variable is required. Protect the Nest origin using your hosting provider/network controls; the proxy does not forward client-supplied forwarding headers.

## Google Workspace And Cloudflare Setup

Use one public website origin for both contributors and editors. Separate role-specific domains are not required.

1. In the [Google Workspace Admin Console](https://admin.google.com/), verify ownership of `dawn-analytics.com` using the DNS verification record Google supplies. Add that record in Cloudflare DNS. Preserve existing MX and other mail records. Create managed staff accounts; a personal Gmail account or alias alone is not a managed identity.
2. In [Google Auth Platform](https://console.cloud.google.com/auth/overview), configure an **External** audience because invited contributors may use Google accounts outside the Workspace. During staging, use Testing status; basic identity scopes (`openid`, `email`, `profile`) may not require a test-user allowlist, but the app must still reject external users without an accepted invitation. Before general production use, move to In production and complete applicable consent/brand verification. Create a Web application OAuth client in [OAuth clients](https://console.cloud.google.com/auth/clients) with the exact callback `https://www.dawn-analytics.com/api/auth/google/callback`. Follow Google's [web-server OAuth guide](https://developers.google.com/identity/protocols/oauth2/web-server) and [production readiness guide](https://developers.google.com/identity/protocols/oauth2/production-readiness/overview). The app still requires the exact Workspace `hd` claim for staff authorization; External audience does not grant portal access by itself.
3. Configure the Nest environment using the settings above. Store the Google client secret and database credentials only in the backend hosting provider's secret store. Confirm the auth database migration has been applied before attempting login; see the migration notes below.
4. Attach `www.dawn-analytics.com` to the existing `dawn-analytics-platform-web` Worker using [Cloudflare custom-domain setup](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/) in the account-specific [Workers & Pages dashboard](https://dash.cloudflare.com/?to=/:account/workers-and-pages). Coordinate DNS changes with the domain owner; do not replace working DNS or mail records blindly. Ensure `/api/*`, `/auth*`, and `/portal*` are excluded from any custom cache-everything rules.
5. In the Worker's Variables and Secrets settings, set server-only `AUTH_API_ORIGIN` to the real reachable HTTPS Nest origin supplied by the API host owner, without `/api`, a path, query, credentials, or fragment. The production API hostname is not recorded in this repository. Do not use `www.dawn-analytics.com`, `dawn-analytics.com`, or the frontend Worker's URL. Keep the environment-specific value out of committed Wrangler config and verify it remains set after deployment. Follow [Cloudflare Worker secrets guidance](https://developers.cloudflare.com/workers/configuration/secrets/). Remove any obsolete `API_ORIGIN` setting.
6. Deploy the API and updated frontend using the approved release process in [Production rollout](production-rollout.md). Open `https://www.dawn-analytics.com/auth` and sign in with a managed staff account. First login creates a `CONTRIBUTOR`. Have an authorized operator assign `EDITOR` to designated reviewers through the approved database administration process; there is no self-service role selector.
7. Verify a contributor can open `/portal` but is redirected away from `/portal/review`. Verify an editor can open `/portal/review`. Test logout, expired sessions, an unmanaged Google account, and a disabled account. Never share callback codes, session cookies, or secrets in screenshots or logs.

These are operator setup steps, not confirmation that external services have been configured. Live Google sign-in also requires a reachable Nest deployment and the required database tables. Resource upload/storage and review/publishing UI integration remain separate work.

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

The current contract includes auth, editorial, and invitation schema. Generated contract artifacts were emitted locally; no database migration was applied.

The latest read-only Prisma status reports `MIGRATION.MARKER_NOT_IN_HISTORY`: the connected database marker starts with `a38b73fa47e8`, and a snapshot with that hash exists on disk. The checked-in initial migration, however, ends at `91e42b5...`; there is no migration edge to the database marker. A snapshot describes a contract but does not prove the live schema and ledger match. Have the database owner verify the actual database schema/ledger and restore the legitimate history, then plan all outstanding auth/editorial/invitation changes from the verified production state. Do not reset, sign a marker, update the database directly, or point refs arbitrarily. Review and test the migration against disposable PostgreSQL before separate approval for shared/production application. See the official [Prisma migration graph](https://www.prisma.io/docs/orm/migrations/the-migration-graph) and [apply workflow](https://www.prisma.io/docs/orm/migrations/applying-a-migration).

## Endpoint Contract

Public login endpoints: `GET /auth/google/start?returnTo=/portal`, `GET /auth/google/callback`.

Session endpoints: `GET /auth/me`, `POST /auth/logout`.

Invitation endpoints: `GET /auth/invitations`, `POST /auth/invitations`, `POST /auth/invitations/:id/revoke` (ADMIN only), and `POST /auth/google/start-invited` (invitation token required).

Editorial endpoints: `GET /editorial/submissions`, `GET /editorial/submissions/:id`, `POST /editorial/articles`, `PATCH /editorial/submissions/:id`, `POST /editorial/submissions/:id/submit`, `GET /editorial/review-queue`, `POST /editorial/submissions/:id/review`, `POST /editorial/submissions/:id/publish`.

Browser paths include `/api` before these paths. Authenticated writes require an exact PUBLIC_ORIGIN Origin header and application/json. DTO validation rejects unknown actor/role fields. Controllers get identity only from the session guard. Expired/absent sessions return 401; unauthorized roles/ownership return 403.

## Verification And Remaining Work

On 22 October 2026, all 67 server tests and 58 client tests passed, along with both workspace typechecks and production builds. These are automated tests, not a live Google callback or real-database migration test. See [Production rollout](production-rollout.md) for the current release blockers and steps.

```powershell
npm test --workspace server -- --runInBand
npm test --workspace client -- --runInBand
npm run typecheck --workspace server
npm run typecheck --workspace client
```

Before production: apply the reviewed migration; rotate secrets; deploy the frontend with the API proxy and configure `AUTH_API_ORIGIN`; test managed/unmanaged accounts and callback replay; verify cookie flags, expiry, role changes, disabled accounts, logout, and ownership using real HTTP requests. Use disposable PostgreSQL and mocked Google for integration tests. Test desktop/mobile and accessibility with Playwright/axe.

Add per-origin/user rate limits for OAuth start/callback and operational monitoring that excludes tokens, cookies, callback query strings, and secrets. Schedule removal of expired login/session records after the chosen audit retention window. Workspace suspension does not automatically revoke application sessions: disable the local account/revoke its sessions through an approved offboarding process. Administrative role assignment/bootstrap remains an operator-managed task, not a browser self-service feature.

Resource staging/upload promotion endpoints intentionally remain closed until storage ownership and file validation can be enforced. Article draft saving/submission is now connected as described above; resource saving and complete publishing/storage integration are not included.
