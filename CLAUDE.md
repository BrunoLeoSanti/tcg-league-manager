# CLAUDE.md — Liga TCG League Manager

## Project overview

Next.js 14 App Router application for managing TCG (HeroClix) league standings. Players are scraped from hcunits.net tournament pages. Data is persisted in Vercel KV (Redis); falls back to an in-memory store for local dev.

## Key commands

```bash
cd league-manager
npm run dev        # dev server on :3000 (or :3001 if port taken)
npm test           # vitest run — all 80+ unit tests
npm run build      # production build
```

## Architecture

```
app/
  page.tsx                      # Home: create/find a league (client component)
  layout.tsx                    # Root layout: fonts, theme script, ThemeToggle
  league/[id]/
    page.tsx                    # Public standings — server component, calls getLeague()
    StandingsView.tsx           # Client component: standings table, tournament list + filters
    admin/
      page.tsx                  # Admin panel (auth gate + panel + MetricsSection)
  api/
    league/
      route.ts                  # POST — create league
      search/route.ts           # GET  — find league by name
      [id]/
        route.ts                # GET/PATCH/DELETE/PUT — read, add tournament, delete, update pts
        team/route.ts           # POST — link a player's team URL (no auth required)
lib/
  types.ts                      # Domain types: League, Tournament, Player
  kv.ts                         # KV storage + in-memory fallback (globalThis singleton)
  scraper.ts                    # hcunits.net scraper: standings + event page + player pages
```

## Data flow for tournament import

1. Admin POSTs `tournamentUrl` + `keyPlain` to `PATCH /api/league/[id]`
2. `scrapeHcunits(url)` runs:
   a. Fetches `/events/{id}/standings/` → players (W-L, OWP/OOWP)
   b. Fetches `/events/{id}/` in parallel → name (JSON-LD), ISO date, format
   c. Fetches each `/events/{id}/players/{pid}/` in parallel → Score + /users/ slug
3. Tournament saved to KV/memory under `league:{id}`

## Storage patterns

- League key: `league:{liga_XXXXXXXXXX}`
- Name index: `liganame:{slug}` → league id
- **Local dev**: `globalThis.__kvMemStore` — shared across Next.js RSC and Route Handler bundles (module isolation workaround)

## Key invariants

- Username is the `/users/<slug>/` segment from hcunits.net player pages — stable across tournaments
- `liga_` prefix is hardcoded in league ID generation
- ptsConfig is always length 8 (positions 1–8)
- The `losses` field on Player is optional — hcunits.net W-L column is combined ("3-0"); no separate L column
- OWP/OOWP come from the "SoS" column as combined "50.0% / 66.1%" percentage string

## See also

- [docs/game-logic.md](docs/game-logic.md) — HeroClix tournament format, scoring, tiebreaker rules
- [docs/metrics-logic.md](docs/metrics-logic.md) — Admin metrics: formulas and definitions
- [docs/scraping-logic.md](docs/scraping-logic.md) — hcunits.net page structure, known column layouts
