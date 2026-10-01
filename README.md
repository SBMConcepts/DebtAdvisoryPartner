# Dawn Analytics Platform

**Dawn Analytics Platform** is a comprehensive, modern web application designed to help South African households manage, understand, and strategically pay off their debt. It provides free, evidence-based tools (avalanche, snowball, and consolidation calculators) alongside educational resources, while serving as a full case-management platform for NCR-registered debt counsellors.

This repository is structured as a **Monorepo** containing both the Next.js frontend client and the NestJS backend server.

## 🏗 Architecture Overview

The project is split into two primary environments:

- **`/client`**: A robust, SEO-optimized Next.js (App Router) application. It handles the public marketing pages, interactive debt calculators, article library, and gated user/counsellor dashboards.
- **`/server`**: A highly scalable NestJS REST API. It handles user authentication (JWT), case state transitions, PostgreSQL database interactions via Prisma, and background worker queues (BullMQ) for PDF generation and email notifications.

## 🚀 Tech Stack

### Frontend (Client)

- Next.js (App Router)
- React 18+
- Tailwind CSS v4 (Custom Light Theme)
- Recharts (for debt trajectory visualization)
- Lucide React (Icons)
- TypeScript

### Backend (Server)

- NestJS
- PostgreSQL
- Prisma ORM
- BullMQ (Background Jobs)
- PayFast (Payment Gateway Integration)
- TypeScript

## 🛠 Prerequisites

Ensure you have the following installed on your local machine:

- Node.js (v18 or higher)
- npm or yarn
- PostgreSQL (running locally or via Docker)
- Redis (required for BullMQ background workers)

## 🏁 Quick Start

To get the entire stack running locally, you'll need to start both the client and server development environments.

### 1. Start the Server

```bash
cd server
npm install
cp .env.example .env  # Update your database credentials
npx prisma db push    # Sync your database schema
npm run start:dev
```
