import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { nanoid } from 'nanoid'
import { getLeague, saveLeague } from '@/lib/kv'
import { scrapeHcunits } from '@/lib/scraper'
import type { Tournament } from '@/lib/types'

type RouteContext = { params: { id: string } }

// GET — public league data (no keyHash)
export async function GET(
  _req: NextRequest,
  { params }: RouteContext
) {
  const league = await getLeague(params.id)
  if (!league) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { keyHash, ...publicLeague } = league
  return NextResponse.json(publicLeague)
}

// PATCH — add a tournament by scraping a URL
export async function PATCH(
  req: NextRequest,
  { params }: RouteContext
) {
  const league = await getLeague(params.id)
  if (!league) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const { tournamentUrl, keyPlain } = await req.json()

  if (!keyPlain || typeof keyPlain !== 'string') {
    return NextResponse.json({ error: 'keyPlain is required' }, { status: 400 })
  }

  const valid = await bcrypt.compare(keyPlain, league.keyHash)
  if (!valid) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  if (!tournamentUrl || typeof tournamentUrl !== 'string') {
    return NextResponse.json({ error: 'tournamentUrl is required' }, { status: 400 })
  }

  const scraped = await scrapeHcunits(tournamentUrl)

  const tournament: Tournament = {
    id: nanoid(8),
    name: scraped.name,
    date: scraped.date,
    url: scraped.url,
    players: scraped.players,
  }

  league.tournaments.push(tournament)
  await saveLeague(league)

  return NextResponse.json(tournament, { status: 201 })
}

// DELETE — remove a tournament by id
export async function DELETE(
  req: NextRequest,
  { params }: RouteContext
) {
  const league = await getLeague(params.id)
  if (!league) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const { tournamentId, keyPlain } = await req.json()

  if (!tournamentId) {
    return NextResponse.json({ error: 'tournamentId is required' }, { status: 400 })
  }
  if (!keyPlain || typeof keyPlain !== 'string') {
    return NextResponse.json({ error: 'keyPlain is required' }, { status: 400 })
  }

  const valid = await bcrypt.compare(keyPlain, league.keyHash)
  if (!valid) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const before = league.tournaments.length
  league.tournaments = league.tournaments.filter((t) => t.id !== tournamentId)

  if (league.tournaments.length === before) {
    return NextResponse.json({ error: 'Tournament not found' }, { status: 404 })
  }

  await saveLeague(league)
  return NextResponse.json({ ok: true })
}

// PUT — update ptsConfig (requires key in body)
export async function PUT(
  req: NextRequest,
  { params }: RouteContext
) {
  const league = await getLeague(params.id)
  if (!league) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const { ptsConfig, keyPlain } = await req.json()

  if (!keyPlain || typeof keyPlain !== 'string') {
    return NextResponse.json({ error: 'keyPlain is required' }, { status: 400 })
  }
  if (!Array.isArray(ptsConfig) || ptsConfig.length === 0) {
    return NextResponse.json({ error: 'ptsConfig must be a non-empty array' }, { status: 400 })
  }

  const valid = await bcrypt.compare(keyPlain, league.keyHash)
  if (!valid) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  league.ptsConfig = ptsConfig.map((v: unknown) => Number(v) || 0)
  await saveLeague(league)
  return NextResponse.json({ ok: true })
}
