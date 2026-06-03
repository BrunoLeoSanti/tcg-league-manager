# Game Logic — HeroClix League

## What is HeroClix

Collectible miniatures game published by WizKids. Players build teams of figures within a point limit and compete in matches.

## Tournament formats (hcunits.net "Type" field)

| Format | Description |
|--------|-------------|
| Silver Pulp | Modern base set + all expansion sets |
| Golden Age | All sets ever released |
| Modern Age | Recent sets only (rolling window) |
| Open | Any format, organizer defines rules |

The format is scraped from `<dt>Type</dt>` on the hcunits.net event page and stored in `Tournament.format`.

## Match structure

- Each match is a 1v1 game
- A match result is W (win) or L (loss); ties are uncommon at competitive level
- Typical rounds per event: 3–6 Swiss rounds depending on player count

## Tiebreakers (Swiss system)

When players have the same record, standings are broken by:
1. **OWP** (Opponent Win %) — average win % of all opponents faced
2. **OOWP** (Opponent's Opponent Win %) — average OWP of opponents

Both are displayed combined in hcunits.net's "SoS" (Strength of Schedule) column as `"50.0% / 66.1%"`.

## League points (ptsConfig)

The app assigns league points based on final position per tournament:

```
ptsConfig = [10, 7, 5, 3, 2, 1, 0, 0]
// index 0 = 1st place = 10pts, index 1 = 2nd place = 7pts, ...
```

These are separate from in-game **Score** (total battle points across all matches in a tournament, stored as `Player.points`).

## Player identity

The stable identifier is the hcunits.net `/users/<slug>/` URL segment (e.g., `leoaquinowb`). Display names can change; the slug does not. The scraper fetches each player's individual event page to extract this slug.

## Data not available in standings table

The following fields require fetching each player's individual event page (`/events/{id}/players/{pid}/`):
- **Score** — total game points in the tournament
- **Username slug** — stable identifier (standings only shows display name)
