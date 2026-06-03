# Metrics Logic — Admin Panel

All metrics are computed client-side in `MetricsSection` from the already-loaded league data.
Tournaments are sorted by `startDate` (ISO) ascending before any computation.

## Summary stats

| Metric | Formula |
|--------|---------|
| Total torneos | `league.tournaments.length` |
| Jugadores únicos | `new Set(all player usernames across all tournaments).size` |
| Promedio asistencia | `sum(t.players.length) / tournament count` |
| Jugador + frecuente | Username with highest tournament appearance count |

## Timeline chart

One bar per tournament (chronological). Each bar is split:
- **Bottom (accent color)** — returning players (appeared in ≥1 prior tournament)
- **Top (muted)** — new players (first appearance in this league)

Bar height is proportional to `max(playerCount across all tournaments)`.

```
newPlayersPerTournament[i].new       = players in T[i] NOT in any T[0..i-1]
newPlayersPerTournament[i].returning = players in T[i] that appeared in ≥1 T[0..i-1]
```

## Top recurring players

```
playerTournamentCount = Map<username, count>
// count = number of distinct tournaments the player appeared in

topPlayers = sort by count DESC, take top 8
barWidth   = (count / maxCount) * 100%
```

## Retención torneo a torneo

For consecutive tournaments T[i] and T[i+1]:
```
retained[i] = |players(T[i]) ∩ players(T[i+1])|
retention%[i] = retained[i] / |players(T[i])| * 100
```

Only shown when there are ≥2 tournaments. High retention indicates a stable player base.

## Interpretation notes

- **OWP/OOWP are per-tournament stats** — they are NOT aggregated in the metrics section since averaging them across tournaments is not meaningful
- **Score (game points)** is also not aggregated — it is format-dependent (300pt events vs 500pt events produce different score scales)
- Metrics use `username` (slug) as the player identity key, so a player whose display name changed is still counted as the same person
