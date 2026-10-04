---
description: "Use when writing or reviewing fintech tests, QA workflows, Prisma integrations, Playwright suites, infrastructure policy, payment handling, authentication, authorization, or audit logging."
applyTo:
  [
    "server/test/**",
    "client/test/**",
    "tests/**",
    "packages/**/test/**",
    ".github/workflows/QA-test-agent.yml",
    "infra/**",
  ]
---

# Fintech Testing Rules

- Use synthetic, clearly fictional values only. Redact South African IDs, account numbers, payment references, and balances in all diagnostics and artifacts.
- Run database-dependent tests against disposable PostgreSQL and Redis instances. Never point tests at a non-test endpoint.
- Test financial values as decimal strings. Assert half-even rounding, precision, and transaction boundaries explicitly; never compare floating-point money values for exact equality.
- Cover successful and denied tenant access with authenticated identities. Server authorization is authoritative.
- Every payment, webhook, or asynchronous financial job requires duplicate-delivery/idempotency and rollback coverage.
- Mock PayFast, Google Cloud KMS, Cloudflare, and bank feeds in pull-request tests. Protected deployment checks may inspect provider configuration without exposing secrets.
- Use `@axe-core/playwright` for user-facing flows and assert accessible validation errors, keyboard behavior, and loading/offline states.
- Do not label a control as PCI-DSS, POPIA, or SOC 2 certified. Record verified technical evidence and external review requirements separately.
