# Boots ROI Agent-Driven Decision Service — Prototype

## What This Is
A demo prototype for Boots ROI showing how an agentic decision service can automatically handle out-of-stock situations by substituting products, routing to stores, splitting shipments, or delaying — all without GenAI/LLM dependencies.

## Tech Stack
- Next.js 14 (App Router) with TypeScript
- Tailwind CSS with Boots brand tokens (no shadcn — direct Tailwind + tokens)
- Plus Jakarta Sans font (Google Fonts)
- SQLite via better-sqlite3 + Drizzle ORM
- Recharts for data visualisation
- Vitest for engine tests

## Key Commands
- `npm run dev` — Start development server
- `npm run build` — Production build
- `npm run start` — Start production server
- `npm run db:push` — Push schema to SQLite
- `npm run test` — Run unit tests

## Architecture
Single Next.js app. API routes in `src/app/api/`. Decision engine is a pure function in `src/lib/engine/`. Database is SQLite, stored at `DATABASE_PATH` env var (default `./data/boots-roi.db`). DB is auto-initialised + seeded on first request.

## Design System
Boots-branded tokens in `globals.css`. Primary navy `#05054B`, blue `#0055A4`, sky `#E6F0FA`, warm bg `#F7F7F5`. Plus Jakarta Sans. Subtle animations: fadeUp, pop, shimmer. Status badges always include text labels (never colour alone).

## Important Rules
1. Decision engine must be DETERMINISTIC — same input = same output.
2. No GenAI/LLM calls.
3. Decisions produce reason codes AND human-readable explanations.
4. Audit events are append-only.
5. Postcode only — no full addresses.
6. Use seed data in `src/lib/seed/demoData.ts`.
7. Status badges high contrast + text labels.
8. Use brand tokens from `globals.css` — not default grays.

## Demo Flow
1. POST `/api/seed` to populate demo data
2. `/queue` — see impacted orders
3. Click order → decision detail
4. `/audit` — full trace
