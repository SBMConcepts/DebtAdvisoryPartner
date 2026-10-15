# Client Directory

## Dawn Analytics Platform - Client

This directory contains the frontend application for Dawn Analytics Platform, built with **Next.js (App Router)** and **Tailwind CSS v4**.

## ✨ Features

- **Public Marketing & Content:** SEO-friendly pages, blog articles, and resource libraries built with Next.js Server Components.
- **Interactive Debt Tools:** Client-side React components utilizing `recharts` to simulate and visualize Avalanche vs. Snowball payoff strategies.
- **Modern UI/UX:** Styled using Tailwind CSS v4 with a custom-built light theme and semantic color mapping (Primary, Accent, Surface).
- **Responsive Design:** Fully responsive layouts tailored for mobile-first users in South Africa.

## 📂 Folder Structure

```bash
client/
├── public/                # Static assets (images, fonts)
├── src/
│   ├── app/               # Next.js App Router (pages, layouts, globals.css)
│   │   ├── (auth)/        # Authentication routes
│   │   ├── (dashboard)/   # Protected application routes
│   │   └── (public)/      # Public marketing, tools, and blog routes
│   ├── components/        # Reusable React components (UI, Charts, Forms)
│   ├── lib/               # Utilities, static content data, and debt calculation logic
```

## 🎨 Theming

We use **Tailwind CSS v4** with a strict Light Theme tailored to the Dawn Analytics Platform brand. All custom colors (Primary, Accent) and system mappings (Background, Surface, Border) are defined directly within `src/app/globals.css` using the `@theme inline` block.

## 🚀 Development Setup

1. **Install Dependencies:**

   ```bash
   npm install
   ```

`npm run deploy` deploys the Worker immediately. `npm run upload` uploads a new
Worker version without serving it, for use with Cloudflare gradual deployments.
