import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { nanoid } from 'nanoid'
import { saveLeague, findLeagueIdByName, registerLeagueName } from '@/lib/kv'
import type { League } from '@/lib/types'

export async function POST(req: NextRequest) {
  try {
    const { name, game, key, ptsConfig } = await req.json()

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return NextResponse.json({ error: 'name is required' }, { status: 400 })
    }
    if (!game || typeof game !== 'string' || game.trim().length === 0) {
      return NextResponse.json({ error: 'game is required' }, { status: 400 })
    }
    if (!key || typeof key !== 'string' || key.length < 4) {
      return NextResponse.json({ error: 'key must be at least 4 characters' }, { status: 400 })
    }
    if (!Array.isArray(ptsConfig) || ptsConfig.length === 0) {
      return NextResponse.json({ error: 'ptsConfig must be a non-empty array' }, { status: 400 })
    }

    // Name uniqueness check
    const existing = await findLeagueIdByName(name)
    if (existing) {
      return NextResponse.json(
        { error: 'Ya existe una liga con ese nombre. Elegí otro nombre.' },
        { status: 409 }
      )
    }

    const keyHash = await bcrypt.hash(key, 10)

    const league: League = {
      id: `liga_${nanoid(10)}`,
      name: name.trim(),
      game: game.trim(),
      keyHash,
      ptsConfig,
      tournaments: [],
      createdAt: new Date().toISOString(),
    }

    await saveLeague(league)
    await registerLeagueName(name, league.id)

    return NextResponse.json({ id: league.id, name: league.name, game: league.game }, { status: 201 })
  } catch (err) {
    console.error('[POST /api/league]', err instanceof Error ? err.message : err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
