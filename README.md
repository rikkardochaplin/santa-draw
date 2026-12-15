# SantaDraw — Secret Santa Generator & Gift Exchange Organizer

Full-stack Secret Santa web application inspired by Secret Santa Organizer — zero account required, designed with a clean editorial stationery aesthetic, backed by **Neon PostgreSQL** + **Drizzle ORM** and built for **Vercel**.

## Features

- **Zero Sign-Up Setup**: Create a Secret Santa exchange in under 2 minutes directly from the landing page (with bulk-paste participant import).
- **Fair Draw Engine with Exclusions**: Randomized MRV backtracking solver guarantees valid derangements (no self-draws) while honoring mutual or one-way exclusion rules, with live solvability validation.
- **Private Organizer Dashboard (`/party/[organizerToken]`)**: Track envelope reveal progress without spoiling who drew whom, copy individual private links or ready-to-send WhatsApp/Slack invite texts, edit event details, redraw, or clone/reuse the group for next year.
- **Tactile Wax-Seal Participant Portal (`/p/[participantToken]`)**: Break the wax seal to reveal your match, hide/show the name for privacy, view and secretly check off items on your giftee's wishlist, manage your own wishlist, and exchange anonymous Q&A messages.
- **Bilingual UI (EN / ID)** & **Curated Gift Ideas Finder**.

## Tech Stack

- **Framework**: Next.js 16 (App Router, React 19, TypeScript)
- **Styling**: Tailwind CSS v4 with semantic design tokens (`Fraunces`, `Plus Jakarta Sans`, `JetBrains Mono`)
- **Database**: Neon Serverless PostgreSQL (`@neondatabase/serverless`) + Drizzle ORM (`drizzle-orm`)
- **Local Preview DB**: Automatic embedded PostgreSQL (`@electric-sql/pglite` stored in `.local-pgdata/`) when `DATABASE_URL` is not set in development
- **Validation**: Zod + Vitest

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. If `.env.local` does not specify `DATABASE_URL`, local development automatically runs real PostgreSQL locally via PGlite.

## Connecting Neon Postgres & Deploying to Vercel

1. Copy `.env.example` to `.env.local` and set your Neon `DATABASE_URL`, **or** link via Vercel Marketplace:
   ```bash
   vercel link
   vercel install neon
   vercel env pull .env.local --yes
   ```
2. Push the Drizzle schema to Neon:
   ```bash
   npm run db:push
   ```
3. Deploy to Vercel:
   ```bash
   vercel --prod
   ```
