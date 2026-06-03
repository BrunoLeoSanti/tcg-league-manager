# Scraping Logic — hcunits.net

## URL patterns

| Page | URL pattern | Used for |
|------|-------------|----------|
| Event landing | `/events/{id}/` | Name (JSON-LD), ISO date, Format |
| Standings | `/events/{id}/standings/` | Player list, W-L, SoS (OWP/OOWP) |
| Player event page | `/events/{id}/players/{pid}/` | Score, stable username slug |

`scrapeHcunits(url)` accepts either the event or standings URL; `/events/{id}/` is normalized to `/events/{id}/standings/`.

## Standings table column layout (as of 2026)

| Column | Header | Content example | Notes |
|--------|--------|-----------------|-------|
| 0 | `` (empty) | `<div>1</div>` | Position |
| 1 | `Player` | `<a href="/events/7430/players/47375/">Full Name</a>` | No /users/ slug here |
| 2 | `W-L` | `3-0` | Combined wins-losses |
| 3 | `SoS` | `50.0% / 66.1%` | Combined OWP / OOWP |
| 4 | `Status` | (empty) | Ignored |

Column detection is header-based (`detectColumns`) with content-pattern fallback for pages where headers differ.

## Event page data sources

- **Name**: JSON-LD `"name"` field in `<script type="application/ld+json">`
- **Date**: JSON-LD `"startDate"` in ISO 8601 format
- **Format**: `<dt>Type</dt> <dd><a href="/formats/...">Silver Pulp</a></dd>`

## Player event page structure

```html
<a href="/users/leoaquinowb/">Full Name</a>  ← stable slug

<dl>
  <dt class="col-sm-3">Score</dt>
  <dd class="col-sm-9">900</dd>
</dl>
<dl>
  <dt class="col-sm-3">Record</dt>
  <dd class="col-sm-9">3-0</dd>
</dl>
```

**Navigation links that must be excluded from username extraction:**
- `/users/` → empty slug
- `/users/me/` → self-reference
- `/users/me/teams/` → nav link; slug would be 'teams' (wrong!)

Filter: regex `^\/users\/([^/]+)\/?$` — exactly one segment after `/users/`; exclude `'me'`.

## Fetch strategy

`scrapeHcunits` makes N+2 requests per tournament import:
1. `GET /events/{id}/standings/` — standings HTML
2. `GET /events/{id}/` — event metadata (parallel with step 3)
3. `GET /events/{id}/players/{pid}/` × N — player details (parallel)

All player page fetches run in `Promise.all`. Failures are swallowed gracefully (player falls back to display-name username, no points set).
