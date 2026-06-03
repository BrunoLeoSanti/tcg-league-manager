[![🇪🇸 Español](https://img.shields.io/badge/lang-es-blue)](README.es.md)

# TCG League Manager

Full-stack web app for managing competitive TCG league standings with automated tournament data import.

## Live Demo

**[https://league-manager-tcg.vercel.app/](https://league-manager-tcg.vercel.app/)**

## Demo

<!-- 
  TO ADD YOUR DEMO:
  1. Record a screen capture (see portfolio checklist for exactly what to show)
  2. Export as demo.gif and drag it into this repo via GitHub's web editor, OR commit it locally
  3. Uncomment the line below:

![TCG League Manager demo](demo.gif)
-->

## Problem It Solves

Running a competitive league season across multiple tournaments is a spreadsheet problem. Organizers manually tally wins, track Strength of Schedule percentages, and recompute standings after every event — then share the results via chat or email.

TCG League Manager eliminates the manual work. An admin pastes a tournament URL from hcunits.net and the app automatically scrapes player results, accumulates season points, and updates a live public standings page that anyone can bookmark — no accounts required, no app installs.

The result: a seasonal ranking system with configurable per-placement scoring, win rate tracking (OWP/OOWP tiebreakers pulled directly from the source data), and per-player team links — all exposed through a single shareable URL.

## Tech Stack

| Technology | Why |
|------------|-----|
| **Next.js 14 App Router** | Server Components + API routes in one project; server-side scraping runs in route handlers without a separate backend |
| **TypeScript** | Catches scraper shape mismatches at compile time — hcunits.net HTML structure is fragile and changes silently |
| **Tailwind CSS** | Rapid responsive UI without a component library dependency |
| **Vercel KV (Redis)** | Zero-config persistence on Vercel free tier; flexible JSON values avoid schema migrations as the data shape evolves |
| **Cheerio** | Fast server-side HTML parsing; hcunits.net renders server-side so no JS execution is needed — 10× faster and simpler than Puppeteer |
| **bcryptjs** | Stateless admin auth without a user database; one bcrypt hash per league, verified on every mutating request |
| **nanoid** | URL-safe, collision-resistant league IDs with a `liga_` prefix |
| **Vitest** | Fast unit testing with native ESM support; no Jest config needed for Next.js + TypeScript |

## Architecture

```
league-manager/
├── app/
│   ├── page.tsx                  # Home — create or find a league
│   ├── layout.tsx                # Root layout, theme script, ThemeToggle
│   └── league/[id]/
│       ├── page.tsx              # Public standings (Server Component)
│       ├── StandingsView.tsx     # Standings table + filters (Client Component)
│       └── admin/
│           └── page.tsx          # Admin panel (auth gate + tournament import)
├── app/api/league/
│   ├── route.ts                  # POST — create league
│   ├── search/route.ts           # GET — find by name
│   └── [id]/
│       ├── route.ts              # GET/PATCH/DELETE/PUT — read, import, delete, update points
│       └── team/route.ts         # POST — link a player's team URL
└── lib/
    ├── types.ts                  # Domain types: League, Tournament, Player
    ├── kv.ts                     # Vercel KV + in-memory fallback for local dev
    └── scraper.ts                # hcunits.net HTML scraper
```

**Data flow for a tournament import:**

1. Admin submits a hcunits.net tournament URL + admin key via the admin panel
2. The server scrapes standings, event metadata, and individual player pages in parallel
3. Player usernames (stable `/users/<slug>/` segments) consolidate results across tournaments
4. Season points accumulate according to a configurable per-placement point table
5. Updated standings are immediately visible on the public page

## Key Technical Decisions

### Why Vercel KV over a SQL database?

League data is a single JSON document per league (player list, tournament list, config). There are no relational queries — the app reads the whole league object on every request. Redis hash storage avoids schema migrations as the data shape evolves, and it deploys with zero configuration on Vercel's free tier.

### Why server-side scraping?

Running Cheerio in Next.js route handlers avoids CORS issues, keeps the HTML processing on the server where it's cacheable, and means the app has no dependency on a browser extension or client-side script. The scraper fetches event metadata and all player pages concurrently with `Promise.all`, completing in 3–8 seconds per tournament.

### Why a bcrypt admin key instead of OAuth?

Each league has exactly one admin. The problem is "prove you know the key," not user management. A bcrypt hash stored with the league object is verified on every mutating API request. No OAuth app registration, no session management, no token refresh.

### Why Cheerio over Puppeteer?

hcunits.net renders its standings HTML server-side. The data is in the initial HTTP response — no JavaScript execution needed. Cheerio parses in milliseconds versus Puppeteer's ~2-second browser launch overhead, has no binary dependencies, and runs in Vercel's serverless runtime without any configuration.

## How to Run Locally

```bash
# 1. Clone the repo and install dependencies
git clone https://github.com/BrunoLeoSanti/tcg-league-manager.git
cd league-manager
npm install

# 2. Set up environment variables
cp .env.example .env.local
# Fill in your Vercel KV credentials (see .env.example for descriptions)
# Tip: skip this step for local dev — the app uses an in-memory store as fallback

# 3. Start the dev server
npm run dev
# Opens at http://localhost:3000 (or :3001 if the port is taken)
```

> **No KV credentials?** The app falls back to an in-memory store for local development. Data resets on server restart, but all features work normally.

## How to Deploy to Vercel

```bash
# 1. Install Vercel CLI
npm i -g vercel

# 2. Log in
vercel login

# 3. Deploy (run from inside the league-manager folder)
vercel
```

Then in the Vercel dashboard:

4. Go to your project → **Storage** → **Create** → **KV Database**
5. Connect the KV database to your project — Vercel automatically injects `KV_URL`, `KV_REST_API_URL`, `KV_REST_API_TOKEN`, and `KV_REST_API_READ_ONLY_TOKEN` into all environments (production, preview, development)
6. Redeploy to pick up the new environment variables:

```bash
vercel --prod
```

> **Free tier:** Serverless functions (100 GB-hours/month) + KV storage (30 MB) — this use case fits comfortably within the free plan.

## Tests

80+ unit tests with Vitest covering scraper HTML parsing, KV storage behavior, and domain type contracts.

```bash
npm test            # run all tests once
npm run test:watch  # watch mode
```
