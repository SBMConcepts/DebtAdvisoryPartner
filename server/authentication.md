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
6. Local Next uses `/api/*` rewrites to AUTH_API_ORIGIN; configure a separate development OAuth client matching the exact local callback and origin. Production requires the documented API proxy and HTTPS cookies. A missing API origin returns 503 and cannot be resolved by frontend code.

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

Set these on the Nest deployment (server `.env.local` takes precedence over `.env` for local development):

```dotenv
GOOGLE_CLIENT_ID=your-web-client-id
GOOGLE_CLIENT_SECRET=your-private-client-secret
GOOGLE_REDIRECT_URI=https://www.dawn-analytics.com/api/auth/google/callback
GOOGLE_WORKSPACE_DOMAIN=dawn-analytics.com
PUBLIC_ORIGIN=https://www.dawn-analytics.com
PORT=3000
DATABASE_URL=your-postgresql-connection
```

Set `AUTH_API_ORIGIN` on the Next.js deployment to the reachable HTTPS Nest origin, without `/api`. The portal server calls `/auth/me` there, forwarding only the session cookie. This setting is server-only: do not prefix it with `NEXT_PUBLIC_`. If the backend requires a gateway credential, integrate it in this server-only call before deployment.

The Next.js `app/api/[...path]/route.ts` handler proxies browser `/api/*` requests to `AUTH_API_ORIGIN` in production. It strips `/api`, preserves query strings, request bodies, redirects, and separate Set-Cookie headers, and disables response caching. Invalid, missing, or looping origins fail closed. No separate API Worker or `API_ORIGIN` variable is required. Protect the Nest origin using your hosting provider/network controls; the proxy does not forward client-supplied forwarding headers.

## Google Workspace And Cloudflare Setup

Use one public website origin for both contributors and editors. Separate role-specific domains are not required.

1. In Google Workspace Admin, verify ownership of `dawn-analytics.com` using the DNS verification record Google supplies. Add that record in Cloudflare DNS. Preserve existing MX and other mail records. Create managed staff accounts; a personal Gmail account or alias alone is not a managed identity.
2. In Google Cloud Console, configure Google Auth Platform for an **External** audience because invited contributors may use Google accounts outside the Workspace. During staging, restrict access to explicitly added test users; complete Google's production consent/verification requirements before broad use. Request only `openid`, `email`, and `profile`. Create a Web application OAuth client with the exact authorized redirect URI `https://www.dawn-analytics.com/api/auth/google/callback`. The app still requires the exact Workspace `hd` claim for staff authorization; External audience does not grant portal access by itself.
3. Configure the Nest environment using the settings above. Store the Google client secret and database credentials only in the backend hosting provider's secret store. Confirm the auth database migration has been applied before attempting login; see the migration notes below.
4. Attach `www.dawn-analytics.com` to the existing `dawn-analytics-platform-web` Cloudflare Worker using its Custom Domains settings, following Cloudflare's DNS conflict prompts. Do not replace working DNS or mail records blindly. Ensure `/api/*`, `/auth*`, and `/portal*` are excluded from any custom cache-everything rules.
5. In the Worker's Variables and Secrets settings, set the server-only `AUTH_API_ORIGIN` to the reachable HTTPS Nest origin, such as `https://your-nest-host.example.com`, without `/api`, a query, credentials, or a fragment. This example is a placeholder, not a deployed host. Do not use `www.dawn-analytics.com`, `dawn-analytics.com`, or the frontend Worker's URL. Make this setting available to the deployment/build environment too if required by your build pipeline. Remove any obsolete `API_ORIGIN` setting.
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

Before production: apply the reviewed migration; rotate secrets; deploy the frontend with the API proxy and configure `AUTH_API_ORIGIN`; test managed/unmanaged accounts and callback replay; verify cookie flags, expiry, role changes, disabled accounts, logout, and ownership using real HTTP requests. Use disposable PostgreSQL and mocked Google for integration tests. Test desktop/mobile and accessibility with Playwright/axe.

Add per-origin/user rate limits for OAuth start/callback and operational monitoring that excludes tokens, cookies, callback query strings, and secrets. Schedule removal of expired login/session records after the chosen audit retention window. Workspace suspension does not automatically revoke application sessions: disable the local account/revoke its sessions through an approved offboarding process. Administrative role assignment/bootstrap remains an operator-managed task, not a browser self-service feature.

Resource staging/upload promotion endpoints intentionally remain closed until storage ownership and file validation can be enforced. Article draft saving/submission is now connected as described above; resource saving and complete publishing/storage integration are not included.
