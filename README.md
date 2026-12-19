# Ticked

A full-stack, multi-tenant task and list management application built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and **Prisma**. Every list and task item is strictly isolated to its authenticated owner at both the relational database schema level and the API/middleware layers.

---

## Key Features

### Core Functionality (Phases 1–6)
- **Strict Multi-Tenant Data Isolation**:
  - `User`, `List`, and `Item` models with explicit foreign keys and cascading deletes (`onDelete: Cascade`).
  - Composite unique key `@@unique([id, userId])` on `List` paired with a composite foreign key `(listId, userId) -> List(id, userId)` on `Item` ensures at the database level that an item can never belong to another user's list.
  - Every API handler and Server Component scopes all reads, updates, and deletes to the verified authenticated `user.id`.
- **Authentication & Access Control**:
  - Passwords hashed with **bcrypt** (`bcryptjs`, cost factor `12`) and timing-safe login verification.
  - Signed `HS256` JWT session cookies (`ticked_session`) with `HttpOnly`, `SameSite=Lax`, and automatic `Secure` flag under HTTPS / production.
  - Edge-compatible Next.js middleware (`src/middleware.ts`) protects `/` and all `/api/lists/*` and `/api/items/*` routes, redirecting unauthenticated page requests to `/login` and returning `401 Unauthorized` for unauthenticated API calls.
- **Lists Management (CRUD)**:
  - Create lists with custom accent colors, rename lists inline (sidebar or header), and delete lists via an accessible confirmation modal showing the item count to be removed.
- **Items Management & Live Counters**:
  - Add tasks with optional notes and due dates, edit inline, toggle done/open with smooth strikethrough styling, delete items, and see **real-time open item counters** per list and across the entire workspace.
- **Responsive UI & Accessibility**:
  - Desktop persistent sidebar and mobile slide-over navigation drawer.
  - Toast notifications (`role="alert"` for errors, `role="status"` for confirmations), screen-reader live announcements (`aria-live="polite"`), skip-to-content link, high-visibility focus rings, ARIA labels on all interactive controls, and keyboard shortcuts (`/` to focus quick-add, `Enter` to save, `Escape` to cancel/close modals).

### Stretch Goals & PWA (Phase 7+)
- **Due Dates & Overdue Indicators**: Optional due date picker per item with color-coded **Overdue** (rose), **Due Today** (amber), and **Upcoming** badges, plus overdue indicator dots in the sidebar.
- **Status Filters & Instant Search**: Segmented **All / Open / Done** tab filters with live counts plus instant per-list task search.
- **Dark Mode**: Class-based light/dark theme toggle persisted to `localStorage` with system preference detection and zero flash of unstyled theme on load.
- **Installable Progressive Web App (PWA)**:
  - Standards-compliant Web App Manifest (`/manifest.webmanifest` via `src/app/manifest.ts`) with custom antialiased PNG (`192x192`, `512x512`, `512x512` maskable, `180x180` Apple touch icon) and SVG icons.
  - Service Worker (`public/sw.js`) with offline fallback page (`/offline`), static asset caching, and strict exclusion of `/api/*` endpoints so private tenant data is never cached.
  - Native **Install App** button (`beforeinstallprompt`) in the top bar when installable, plus safe-area viewport configuration for standalone mobile/desktop display.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 15 (App Router, React 19) |
| Language | TypeScript (strict mode) |
| Styling | Tailwind CSS 3 (`darkMode: "class"`) |
| ORM & Database | Prisma 6 (SQLite locally; PostgreSQL-ready for production) |
| Auth & Crypto | `bcryptjs` (cost 12) + `jose` (`HS256` signed HttpOnly cookies) |
| Validation | Zod |
| Icons | Lucide React |

---

## Quick Start (Local Development)

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env` and adjust values as needed:
```bash
cp .env.example .env
```

| Variable | Description | Default (dev) |
| --- | --- | --- |
| `DATABASE_URL` | Prisma database connection URL | `file:./dev.db` |
| `SESSION_SECRET` | Secret key (32+ chars) for signing JWT session cookies | Dev fallback in `.env` |
| `SECURE_COOKIES` | Set to `"true"` under HTTPS (auto-enabled in production) | `"false"` |
| `NEXT_PUBLIC_APP_URL` | Public base URL of the app | `http://localhost:3000` |

### 3. Push schema & seed the database
```bash
npm run db:generate
npm run db:push
npm run db:seed
```

### 4. Validate the seeded test account
```bash
npm run verify:seed
```

### 5. Start the development server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Seeded Test Account

Running `npm run db:seed` creates an idempotent primary test account with sample lists (`Work Sprint`, `Personal`, `Groceries`), open/done items, and overdue/upcoming due dates:

- **Email**: `testuser@example.com`
- **Password**: `Password123!`

A secondary account (`isolateduser@example.com` / `Password123!`) is also seeded with private data so you can verify strict cross-tenant isolation.

---

## API Reference

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Health check & DB connectivity probe |
| `POST` | `/api/auth/signup` | Public | Register a new user & set session cookie |
| `POST` | `/api/auth/login` | Public | Verify credentials & set session cookie |
| `POST` | `/api/auth/logout` | Public | Clear session cookie |
| `GET` | `/api/auth/me` | Required | Return authenticated user summary |
| `GET` | `/api/lists` | Required | List authenticated user's lists & items |
| `POST` | `/api/lists` | Required | Create a new list owned by current user |
| `GET` | `/api/lists/:listId` | Required | Fetch a single owned list (`404` if unowned) |
| `PATCH` | `/api/lists/:listId` | Required | Rename or recolor an owned list |
| `DELETE` | `/api/lists/:listId` | Required | Delete an owned list and cascade its items |
| `POST` | `/api/lists/:listId/items` | Required | Add an item to an owned list |
| `PATCH` | `/api/items/:itemId` | Required | Update title, notes, due date, or `isDone` |
| `DELETE` | `/api/items/:itemId` | Required | Delete an owned item |

---

## HTTPS Production Deployment Guide

This project is pre-configured for secure HTTPS deployment on platforms such as **Vercel**, **Render**, or **Railway**:

1. **Database**: Update `provider = "postgresql"` in `prisma/schema.prisma` and supply a managed PostgreSQL `DATABASE_URL` (e.g., Neon, Supabase, Railway, or RDS).
2. **Environment Variables**:
   - `DATABASE_URL`: Production PostgreSQL connection string (with `?sslmode=require`).
   - `SESSION_SECRET`: Cryptographically random 32+ character string (`openssl rand -hex 32`).
   - `SECURE_COOKIES`: `"true"` (ensures cookies are only sent over HTTPS).
   - `NEXT_PUBLIC_APP_URL`: Your production `https://...` origin.
3. **Security Headers**: `next.config.ts` automatically sends `Strict-Transport-Security` (HSTS in production), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, and `Permissions-Policy`.
4. **Build & Migrate**:
   ```bash
   npx prisma migrate deploy
   npm run build
   npm run start
   ```
5. **Health Probe**: Point your platform's health check to `GET /api/health`.

---

## Available Scripts

- `npm run dev` — Start Next.js development server
- `npm run build` — Generate Prisma Client and build production bundle
- `npm run start` — Start production Next.js server
- `npm run typecheck` — Run TypeScript type checking (`tsc --noEmit`)
- `npm run lint` — Run ESLint checks
- `npm run db:push` — Sync Prisma schema with database
- `npm run db:seed` — Seed `testuser@example.com` and sample lists/items
- `npm run verify:seed` — Validate test account credentials, seed data, and tenant isolation
