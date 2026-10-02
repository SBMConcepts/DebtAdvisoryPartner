# Server Directory

## Debt Advisory Platform - Server

This directory contains the backend REST API for Dawn Analytics Platform, built with **NestJS**, **Prisma**, and **PostgreSQL**.

## ✨ Features

- **Robust Architecture:** Modular NestJS design pattern ensuring high cohesion and loose coupling.
- **Type-Safe Database:** Prisma ORM integrated with PostgreSQL for robust data modeling and automated migrations.
- **Authentication:** JWT-based stateless authentication with role-based access control (Consumer, Counsellor, PDA, Admin).
- **Background Processing:** BullMQ integration backed by Redis to handle heavy tasks like PDF generation (NCA compliance forms) and email dispatch.
- **Payments:** Webhook handlers and checkout generation for the PayFast payment gateway.

## PayFast idempotency integration test

Run `npm run test:e2e` with `PREMIUM_USER_JWT` set to a valid premium-user token against a running backend. The test targets `http://localhost:3000/api/v1` by default; set `API_URL` to override it. The PayFast checkout test is skipped when `PREMIUM_USER_JWT` is not set. It requires the checkout endpoint and idempotency handling to be available in the target backend.

## 📂 Folder Structure

```bash
server/
├── prisma/                # Prisma schema and database migrations
├── src/
│   ├── common/            # Global decorators, guards, filters, interceptors
│   ├── config/            # Environment configurations
│   ├── database/          # Prisma client service
│   ├── modules/           # Feature modules (Auth, Users, Cases, Creditors)
│   ├── workers/           # BullMQ job processors (PDFs, Emails)
│   ├── app.module.ts      # Root module
│   └── main.ts            # Application entry point
```

## 🗄 Database Schema Overview

The database is heavily normalized to support the South African National Credit Act (NCA) workflow:

- `User`: Handles all authentication and KYC.
- `Case`: Tracks the state machine of a debt review application.
- `Creditor` & `Agreement`: Maps the consumer's debt to specific financial institutions.
- `Document`: Tracks signed S3 URLs for ID verification, bank statements, and court forms.
