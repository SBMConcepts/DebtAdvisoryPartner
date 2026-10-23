# Production Rollout: Contributor Invitations And Article Workflow

This is a release runbook, not evidence that production has been deployed. No live database, OAuth configuration, DNS, Cloudflare Worker, or Nest hosting changes were made while preparing it.

## Release Scope

The release includes the footer sign-in link, Google Workspace sign-in, administrator-created invitations for external Google contributors, contributor draft management and submission, and the existing editor/admin review authorization. It does not include resource upload/storage or reviewer/publishing UI.

Known architecture: Next.js on a Cloudflare Worker; a separate NestJS API; PostgreSQL. The production API provider, image registry, deployment pipeline, domain setup, and on-call owner are not identified in the repository. Confirm these with the service owner before executing provider-specific steps.

## Official Platform Links

These are vendor-owned documentation or console entry points. Console links may require the correct account or organization. The production Nest hostname, Google Cloud project ID, Cloudflare account/zone IDs, and account-specific URLs must come from the service owner; this repository cannot safely invent them.

- Google Workspace Admin Console: [admin.google.com](https://admin.google.com/)
- Google Cloud Console: [Google Auth Platform overview](https://console.cloud.google.com/auth/overview), [OAuth clients](https://console.cloud.google.com/auth/clients), [audience setup](https://support.google.com/cloud/answer/15549945)
- Google official guidance: [OAuth web-server flow](https://developers.google.com/identity/protocols/oauth2/web-server), [OAuth app state and production readiness](https://developers.google.com/identity/protocols/oauth2/production-readiness/overview), [Workspace considerations](https://developers.google.com/identity/protocols/oauth2/production-readiness/google-workspace)
- Cloudflare: [Workers & Pages dashboard](https://dash.cloudflare.com/?to=/:account/workers-and-pages), [Workers docs](https://developers.cloudflare.com/workers/), [OpenNext on Workers](https://developers.cloudflare.com/workers/framework-guides/web-apps/opennext/), [Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/), [custom domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/), [gradual deploys](https://developers.cloudflare.com/workers/versions-and-deployments/gradual-deployments/), [rollback](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/)
- Prisma: [migration graph](https://www.prisma.io/docs/orm/migrations/the-migration-graph), [applying migrations](https://www.prisma.io/docs/orm/migrations/applying-a-migration), [migration status](https://www.prisma.io/docs/cli/migration-status)
- NestJS: [deployment guide](https://docs.nestjs.com/deployment)

Do not use an example hostname as a production endpoint. The callback below is the repository's configured public domain; verify the domain and DNS with its owner before use. Never derive the API origin from the public website origin.

## Stop-Ship Findings

Do not release until each item is resolved and verified:

1. **Database history is unreconciled.** The read-only Prisma migration status reports `MIGRATION.MARKER_NOT_IN_HISTORY`; the configured database marker starts `a38b73fa47e8`. A snapshot with that name exists, but the only migration's `migration.json` points from empty to `91e42b5...`, so there is no migration edge to the marker. A snapshot describes a contract; it does not prove the live tables/ledger match. Have the database owner verify the actual schema and ledger, then restore the legitimate history. Never use `prisma db sign`, `prisma db update`, reset, or a guessed baseline as a shortcut.
2. **Google OAuth must allow the invited identities.** An Internal-only OAuth audience blocks users outside the Workspace. Configure an External audience, test-user restrictions for staging, and the appropriate Google production consent/verification before opening invitations. Continue to authorize staff only from verified managed Workspace claims; external audience membership is not application authorization.
3. **Production API host is unknown.** `AUTH_API_ORIGIN` must identify the real reachable HTTPS Nest origin, not the public site or Worker. Obtain it from the API operator; do not invent a hostname. Verify TLS, network restrictions, health monitoring, secret storage, and rollback.
4. **The API container workflow is being prepared, not deployed.** The new root-context Dockerfile uses the root lockfile, separates `api` and `migrator` targets, excludes env files, and does not migrate at API startup. Validate the image and select an API host before use. The migration target requires a valid reviewed `prod` ref. Never run schema migrations in every API replica.
5. **Production rate limiting needs a shared control.** The app guard is process-local, so it is not a reliable limit across multiple API replicas. Add and test a shared edge/gateway limit for OAuth start/callback and invitation operations; set trusted proxy behavior explicitly.
6. **Administrator access must be ready.** Confirm at least one trusted ADMIN can access `/portal/invitations`. No client request or invitation can assign ADMIN or EDITOR.

## Phase 0: Ownership And Change Control

- Name the release owner, API operator, database owner, Cloudflare operator, and incident contact. Record the exact production website origin, Nest origin, database environment, Cloudflare Worker/environment, DNS owner, and rollback decision-maker.
- Confirm production secrets are in provider secret stores and rotate any previously exposed credentials. Do not paste secrets into issues, terminal transcripts, build args, image layers, logs, or this repository.
- Confirm database backup/PITR coverage and complete a restore rehearsal into a disposable environment. Record the backup time and restore evidence.
- Keep the change behind an operationally controlled release window. No production database migration or Worker deployment is authorized by this document.

## Phase 1: Reconcile And Migrate The Database

1. Use a read-only connection and the database owner to identify exactly which schema and data correspond to marker `a38b73fa47e8...`; compare the actual schema and ledger with the checked-in snapshot and initial migration history. The snapshot is not proof that the live database matches.
2. Repair the legitimate migration graph/history as a reviewed source-control change. Generate a migration from the verified actual starting point to the intended contract. Include all pending auth/editorial changes, not just invitation fields. Review the SQL/operations and lock behavior; verify it preserves existing users, role values, editorial submissions, and audit records.
3. Apply the candidate migration to a disposable PostgreSQL instance restored from a representative backup. Run `npm run db:local:verify --workspace server`, focused integration tests, and checks for existing user/role/content counts. Test concurrent invitation acceptance/revocation and stale article revisions.
4. Confirm the migration is additive/backward-compatible with the currently deployed API. Take and verify a fresh production backup/PITR point. Have the database owner explicitly approve the production migration plan and maintenance window.
5. Apply the reviewed production migration once as a controlled deployment job. Verify schema state and application connectivity before deploying code. Never run migration commands in each web/API replica.

Commands from the repository root for local validation (use only an explicitly disposable database for migration commands):

```powershell
npm run contract:emit --workspace server
npm exec --workspace server -- prisma migration graph
npm exec --workspace server -- prisma migration check
npm run test --workspace server -- --runInBand
npm run typecheck --workspace server
npm run db:local:verify --workspace server
```

The existing `db:local:reset` removes its Docker volume; do not run it against any environment containing data you need.

## Phase 2: Prepare Google OAuth And Secrets

Configure the Google OAuth client before enabling external invitations. Follow Google's official [OAuth web-server guide](https://developers.google.com/identity/protocols/oauth2/web-server), [audience guide](https://support.google.com/cloud/answer/15549945), and [production readiness overview](https://developers.google.com/identity/protocols/oauth2/production-readiness/overview):

Audience: External because invited contributors may be outside the Workspace. In Testing status, Google may allow the basic identity scopes without a test-user allowlist; the application must still reject external accounts without a valid invitation. Move to In production and complete applicable consent/brand verification before general use. Do not use Testing as the production launch configuration.

- Store `GOOGLE_CLIENT_SECRET` and `DATABASE_URL` only in the API provider's secret manager. Set `PORT` according to the host. Do not make secrets `NEXT_PUBLIC_*` or bake them into images.
- Set Cloudflare Worker runtime `AUTH_API_ORIGIN` to the Nest HTTPS origin without `/api`, path, query, credentials, or fragment. Validate that it does not point back to `www.dawn-analytics.com`, `dawn-analytics.com`, or the frontend Worker.
- Validate that the Nest origin is protected by provider/network controls and does not trust arbitrary forwarded headers. Ensure Cloudflare/API proxy preserves `Location`, every `Set-Cookie`, request bodies, query strings, and no-store behavior.

Keep separate development, staging, and production OAuth clients, callback URIs, databases, API origins, and Worker environments. Never reuse production tokens/cookies in staging.

## Phase 3: Build And Verify Release Artifacts

Run the repository gates from the root using the committed lockfile:

```powershell
npm ci
npm test
npm run typecheck
npm run lint
npm run build
```

Build both targets from the repository root using the root lockfile:

```powershell
docker build --file server/Dockerfile --target api --tag debt-advisory-api:<commit> .
docker build --file server/Dockerfile --target migrator --tag debt-advisory-api-migrator:<commit> .
```

The API image uses the root lockfile, compiles the financial-domain/server workspaces, copies only runtime artifacts, excludes env files through root `.dockerignore`, runs as non-root, and never migrates on startup. The separate migrator target requires a reviewed `prod` ref and is a one-shot job only. Build and test it locally after Docker finishes; do not deploy it until database history is repaired. Its `/` healthcheck confirms process liveness, not database readiness. Confirm DB connectivity through staging smoke tests and host monitoring. Pin/record the base image and API image digest.

Build and retain immutable API image and Cloudflare Worker artifacts. Preview the exact Worker build and API image against staging; do not build one artifact for testing and a different one for production.

## Phase 4: Staging Acceptance

Use an isolated staging database migrated through the reviewed graph and External-audience OAuth in Testing status. Google may not require test-user allowlisting for basic identity scopes, but application invitations remain mandatory. Exercise the whole flow over HTTPS with real browser cookies and mocked/sandboxed external services where appropriate:

- Managed Workspace staff can sign in; arbitrary external users cannot onboard without an invitation.
- An ADMIN creates an invite, receives the raw link once, and sees only safe metadata in the list. Editor/contributor and anonymous users cannot list/create/revoke invites or open the admin page.
- The invite is accepted only by the matching verified Google email; wrong account, expired, revoked, accepted/replayed, and superseded token transactions fail closed. A returning accepted contributor can sign in without the link.
- Revocation blocks the pending link, future sign-in, and an active session. Role is CONTRIBUTOR only; privileged role changes stay operator-managed.
- Contributors create, reopen, update, and submit an article. A stale revision returns conflict without losing editor text. A different contributor cannot read or mutate it. Contributors cannot review/publish; editor/admin permissions remain unchanged.
- Verify logout, disabled-user behavior, state/nonce/PKCE/browser binding, callback replay, cookie flags, and server-side Origin/content-type validation.
- Confirm the shared gateway rate limits across multiple API replicas. Confirm logs/monitoring omit OAuth query parameters, cookies, invitation tokens/request bodies, and authorization URLs.
- Test mobile/desktop layout, keyboard/screen-reader operation, clipboard fallback, API outage/expired-session states, and recovery after failed save/submit.

Staging exit requires a signed-off test report, successful backup restore rehearsal, no open high-severity security findings, and an identified production admin/reviewer roster.

## Phase 5: Production Release

1. Announce the window and freeze unrelated migrations/releases. Confirm dashboards, alert routing, backup/PITR, database owner, and rollback authority.
2. Apply the approved additive schema migration once. Verify migration marker, schema, pre-existing data, and API DB connectivity.
3. Deploy the API image to a canary/one replica. Confirm health/readiness, auth endpoints, DB pool health, error rates, and redacted logs. Expand API replicas only after the canary remains healthy.
4. Configure Google External audience as In production, complete applicable consent/brand verification, and register the exact OAuth callback. Verify API secrets and Cloudflare `AUTH_API_ORIGIN` using provider secret/config views without echoing values.
5. Preview the Cloudflare Worker using `npm run preview --workspace client`. After approval, deploy using `npm run deploy --workspace client`, which publishes immediately. For traffic-split rollout, follow [Wrangler gradual deployment](https://developers.cloudflare.com/workers/versions-and-deployments/gradual-deployments/) after verifying OpenNext adapter compatibility. Confirm the deployed Worker version and custom domain.
6. Run production smoke tests: `/auth` returns 200; `/api/auth/me` without a session returns 401 and `Cache-Control: no-store`; Google start returns a safe redirect and short-lived HttpOnly/Secure/SameSite=Lax host-only login cookie; callback establishes the host-only session cookie and returns to `/portal`; `/portal/invitations` is ADMIN-only; API proxy preserves cookies and redirects. Use an approved staff test account and a designated low-risk invited account. Do not put callback URLs/codes or cookies into evidence.
7. Make one internal contributor invitation, accept it with the test account, verify contributor permissions, test logout, and revoke it. Verify revocation takes effect immediately. Do not invite the full contributor roster until checks pass.
8. Monitor API 4xx/5xx, OAuth failure rates, DB connection/lock/latency, Worker 5xx, rate-limit events, and invitation/audit activity for the agreed observation window. Expand invitations in batches with an owner assigned to each batch.

## Rollback And Incident Handling

- If the Worker is unhealthy, route traffic back to the previously approved Worker version. If the API is unhealthy, restore the prior API image only if it is compatible with the additive schema. Keep the schema in place; use a forward repair rather than a destructive down migration.
- If migration verification fails, stop before deploying application code and restore only under the database owner's approved recovery plan. Never improvise by signing a marker or resetting a shared database.
- If invitations are abused, pause invitation creation at the shared gateway/admin operations layer, revoke affected invites, review audit records, rotate exposed OAuth credentials if needed, and revoke impacted sessions. Preserve records required for investigation.
- Notify affected operators/contributors as appropriate, document timeline and impact, and do not resume invitations until the incident owner signs off.

## Current Readiness

As of 22 October 2026, automated server/client suites, typechecks, and production frontend/server builds passed in the development workspace. No live OAuth callback or real-database integration was performed. The migration marker is unresolved; the local API origin and production Nest hosting target have not been verified; OAuth audience setup is external operator work; and the checked-in API Dockerfile/lockfile workflow is invalid as described above. Production deployment is therefore **blocked**, not complete.
