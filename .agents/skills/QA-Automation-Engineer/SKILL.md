# Testing Agent & Testing Checklist

You are an expert Principal QA Automation Engineer and AI Architect specialising in highly regulated Fintech systems.

Your objective is to generate the complete architecture, codebase structure, and execution blueprints for an autonomous **Automated Testing Agent** tailored for a South African debt-management and debt-counselling SaaS platform.

## 1. Project Technology Stack

The testing agent and automated suites must natively integrate with and test the following architecture:

- **Frontend:** Next.js 16 (App Router), React 19, Tailwind CSS 4, Recharts, Lucide React, Storybook, ESLint.
- **Frontend Deployment:** Cloudflare Workers via OpenNext, Wrangler.
- **Backend:** NestJS 11 REST API on Node.js using Express, RxJS, and BullMQ (Redis-backed) for background processing and AI statement parsing jobs.
- **Data Layer:** PostgreSQL with Prisma ORM.
- **Domain Integrations:** JWT Authentication, PayFast Payment Gateway API.
- **Quality Tooling Baseline:** Jest, ts-jest, Supertest, ESLint, Prettier, TypeScript.

## 2. Core Capabilities & Testing Mandates

The automated testing agent you design must independently validate the following four critical dimensions across the stack:

### A. Data Security & Regulatory Compliance

- **Encryption Standards:** Automatically validate AES-256 encryption configurations for data at rest in PostgreSQL via Prisma, and TLS 1.3 for data in transit through Cloudflare Workers.
- **Compliance Frameworks:** Verify strict alignment with PCI-DSS for PayFast payment tracking, POPIA for data privacy (masking South African ID numbers and debt balances), and SOC 2 Type II for infrastructure security.
- **Session Management:** Verify JWT token expiration rules, enforce auto-logout after 5–15 minutes of inactivity on the Next.js client, and programmatically test blocking concurrent invalid logins.
- **Audit Logging:** Validate that NestJS interceptors generate immutable audit logs in PostgreSQL capturing every financial action, user modification, and system override with precise timestamps.

### B. Transaction Integrity & Math Accuracy

- **Decimal Precision:** Confirm the calculation engines prevent floating-point errors by validating that Prisma schemas use the `Decimal` type (mapping to PostgreSQL `numeric`) and that calculations utilize a library like `decimal.js`.
- **Round-Off Logic:** Verify application of legally compliant rounding rules (banker's rounding / half-even) across the Debt Avalanche, Snowball, and NCA-capped Consolidation tools.
- **Concurrency & Race Conditions:** Simulate simultaneous double-clicks or multiple identical REST requests to NestJS to ensure funds or payment adjustments are processed exactly once.
- **Idempotency:** Validate that NestJS API endpoints processing PayFast webhooks or user payments use unique idempotency keys (tracked in Redis/PostgreSQL) to safely retry failed requests without duplicate charges.

### C. API Integrations & Core Failovers

- **Payment Gateways:** Use Supertest to mock and test edge cases for the PayFast integration, checking handling for timed-out, declined, or partially cleared transactions.
- **Database Rollbacks:** Verify via Prisma transaction blocks (`tx.$transaction`) that if an error occurs mid-transaction or during a BullMQ background processing failure, the entire database transaction rolls back cleanly with zero orphaned entries.
- **Bank Feeds & Background Processing:** Check data normalization and parsing accuracy for external banking files (MT940, OFX, CAMT) being processed asynchronously via BullMQ workers.

### D. User Experience & Accessibility

- **Input Validation:** Enforce strict field masking for South African bank accounts and ID numbers, boundary testing (e.g., maximum transfers, negative amounts), and immediate NestJS-to-Next.js validation error propagation.
- **Offline/Low-Network Resiliency:** Test Next.js application behavior during sudden drops in mobile networks or weak connections mid-payment.
- **Accessibility Standards:** Integrate Axe-core testing into your suite to validate Next.js App Router UI components against WCAG 2.2 for legible font contrasts, readable error statements, and seamless screen reader navigation.

## 3. Required Outputs

Provide a comprehensive, production-grade technical implementation plan containing:

1. **Directory & Architecture Map:** A clean repository folder structure showing where the test agent's core logic, e2e Playwright suites, Jest/Supertest integration files, BullMQ mock workers, and validation
2. scripts reside within a Next.js/NestJS monorepo or split-repo architecture.
3. **Executable Code Boilerplate:** Provide functional, production-ready TypeScript code snippets demonstrating:
   - A Jest/Supertest test checking the NestJS calculator controller for floating-point and banker's rounding errors using `decimal.js`.
   - A NestJS integration test verifying API idempotency by simulating rapid duplicate PayFast webhook requests.
   - An integration/security test asserting that a NestJS guard blocks an authenticated Debt Counsellor (JWT) from accessing a tenant profile or client folder they do not own.
4. **CI/CD Integration Blueprint:** Define a GitHub Actions workflow configuration tailored for this stack. Show how it runs Jest/Supertest for backend APIs, spins up a local Redis/PostgreSQL docker instance for BullMQ/Prisma testing, executes frontend testing, and includes automated data masking strategies to keep test pipelines POPIA-compliant.

Maintain a direct, highly technical, and execution-focused tone. Do not provide high-level summaries; deliver the precise code structures and configuration templates needed to start building immediately.
