import { NextRequest, NextResponse } from 'next/server'
import { getLeague, saveLeague } from '@/lib/kv'

type RouteContext = { params: { id: string } }

const VALID_HOSTS = ['hcunits.net', 'www.hcunits.net']

function isValidTeamUrl(raw: string): boolean {
  try {
    const url = new URL(raw)
    return VALID_HOSTS.includes(url.hostname) && url.pathname.startsWith('/teams/')
  } catch {
    return false
  }
}

// POST — link (or update) a player's team URL in a tournament. No auth required.
export async function POST(
  req: NextRequest,
  { params }: RouteContext
) {
  const league = await getLeague(params.id)
  if (!league) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const { tournamentId, username, teamUrl: rawTeamUrl } = await req.json()
  const teamUrl = typeof rawTeamUrl === 'string' ? rawTeamUrl.trim() : rawTeamUrl

  if (!tournamentId || !username || !teamUrl) {
    return NextResponse.json(
      { error: 'tournamentId, username and teamUrl are required' },
      { status: 400 }
    )
  }

  if (!isValidTeamUrl(teamUrl)) {
    console.error('[team/link] invalid teamUrl:', teamUrl)
    return NextResponse.json(
      { error: `teamUrl debe ser una URL de hcunits.net/teams/ — recibido: ${teamUrl}` },
      { status: 400 }
    )
  }

  const tournament = league.tournaments.find((t) => t.id === tournamentId)
  if (!tournament) {
    console.error('[team/link] tournament not found:', tournamentId, '— available:', league.tournaments.map(t => t.id))
    return NextResponse.json({ error: 'Tournament not found' }, { status: 404 })
  }

  const player = tournament.players.find(
    (p) => p.username.toLowerCase() === String(username).toLowerCase()
  )
  if (!player) {
    console.error('[team/link] player not found:', username, '— available:', tournament.players.map(p => p.username))
    return NextResponse.json({ error: `Player "${username}" not found in tournament` }, { status: 404 })
  }

  player.team = teamUrl
  await saveLeague(league)

  return NextResponse.json({ ok: true })
}
