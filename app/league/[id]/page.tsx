import { notFound } from 'next/navigation'
import { getLeague } from '@/lib/kv'
import type { League, Tournament } from '@/lib/types'
import StandingsView from './StandingsView'

export const dynamic = 'force-dynamic'

export interface PlayerStats {
  username: string
  totalPoints: number
  tournamentsPlayed: number
  totalWins: number
  totalLosses: number
  winrate: number       // 0–1
  bestResult: number    // lowest position = best
  results: {
    tournamentId: string
    tournamentName: string
    date: string
    pos: number
    wins: number
    losses?: number
    points: number      // league points (from ptsConfig)
    gamePoints?: number // actual game points scored in the tournament
    owp?: number
    oowp?: number
  }[]
}

function computeStats(tournaments: Tournament[], ptsConfig: number[]): PlayerStats[] {
  const map = new Map<string, PlayerStats>()

  for (const t of tournaments) {
    for (const p of t.players) {
      const pts = ptsConfig[p.pos - 1] ?? 0
      const losses = p.losses ?? 0
      const result = {
        tournamentId:   t.id,
        tournamentName: t.name,
        date:           t.date,
        pos:            p.pos,
        wins:           p.wins,
        ...(p.losses   !== undefined ? { losses: p.losses }   : {}),
        points:         pts,
        ...(p.points   !== undefined ? { gamePoints: p.points } : {}),
        ...(p.owp      !== undefined ? { owp: p.owp }           : {}),
        ...(p.oowp     !== undefined ? { oowp: p.oowp }         : {}),
      }
      const existing = map.get(p.username)
      if (existing) {
        existing.totalPoints      += pts
        existing.tournamentsPlayed += 1
        existing.totalWins        += p.wins
        existing.totalLosses      += losses
        existing.winrate = existing.totalWins / (existing.totalWins + existing.totalLosses) || 0
        existing.bestResult = Math.min(existing.bestResult, p.pos)
        existing.results.push(result)
      } else {
        map.set(p.username, {
          username:          p.username,
          totalPoints:       pts,
          tournamentsPlayed: 1,
          totalWins:         p.wins,
          totalLosses:       losses,
          winrate:           p.wins / (p.wins + losses) || 0,
          bestResult:        p.pos,
          results:           [result],
        })
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => b.totalPoints - a.totalPoints)
}

export default async function LeaguePage({ params }: { params: { id: string } }) {
  const league = await getLeague(params.id) as League | null
  if (!league) notFound()

  const stats = computeStats(league.tournaments, league.ptsConfig)

  // Strip keyHash before passing to client
  const { keyHash: _omit, ...publicLeague } = league

  return <StandingsView league={publicLeague} stats={stats} leagueId={params.id} />
}
