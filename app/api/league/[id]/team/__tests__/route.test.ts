import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'
import type { League } from '@/lib/types'

vi.mock('@/lib/kv', () => ({
  getLeague: vi.fn(),
  saveLeague: vi.fn().mockResolvedValue(undefined),
}))

import { POST } from '../route'
import { getLeague, saveLeague } from '@/lib/kv'

const leagueWithPlayer: League = {
  id: 'liga_test',
  name: 'Test League',
  game: 'heroclix',
  keyHash: '$2b$10$storedHash',
  ptsConfig: [10, 7, 5],
  tournaments: [
    {
      id: 'tourn_1',
      name: 'Round 1',
      date: '2026-05-15',
      url: 'https://hcunits.net/tournaments/1/',
      players: [{ username: 'darkwing', pos: 1, wins: 5, losses: 0 }],
    },
  ],
  createdAt: '2026-06-01T00:00:00Z',
}

const ctx = { params: { id: 'liga_test' } }

function makeRequest(body: object): NextRequest {
  return new NextRequest('http://localhost/api/league/liga_test/team', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json' },
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(getLeague).mockResolvedValue(structuredClone(leagueWithPlayer))
})

describe('POST /api/league/[id]/team', () => {
  it('updates the player team URL and returns ok', async () => {
    const req = makeRequest({
      tournamentId: 'tourn_1',
      username: 'darkwing',
      teamUrl: 'https://hcunits.net/teams/42/',
    })
    const res = await POST(req, ctx)
    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.ok).toBe(true)
    const saved = vi.mocked(saveLeague).mock.calls[0][0]
    expect(saved.tournaments[0].players[0].team).toBe('https://hcunits.net/teams/42/')
  })

  it('matches username case-insensitively', async () => {
    const req = makeRequest({
      tournamentId: 'tourn_1',
      username: 'DaRkWiNg',
      teamUrl: 'https://hcunits.net/teams/42/',
    })
    const res = await POST(req, ctx)
    expect(res.status).toBe(200)
  })

  it('requires no authentication', async () => {
    // No auth headers — should succeed
    const req = makeRequest({
      tournamentId: 'tourn_1',
      username: 'darkwing',
      teamUrl: 'https://hcunits.net/teams/42/',
    })
    const res = await POST(req, ctx)
    expect(res.status).toBe(200)
  })

  it('returns 400 for a teamUrl from a foreign domain', async () => {
    const req = makeRequest({
      tournamentId: 'tourn_1',
      username: 'darkwing',
      teamUrl: 'https://evil.com/teams/42/',
    })
    const res = await POST(req, ctx)
    expect(res.status).toBe(400)
  })

  it('returns 400 for a hcunits.net URL not under /teams/', async () => {
    const req = makeRequest({
      tournamentId: 'tourn_1',
      username: 'darkwing',
      teamUrl: 'https://hcunits.net/tournaments/1/',
    })
    const res = await POST(req, ctx)
    expect(res.status).toBe(400)
  })

  it('returns 400 for a malformed URL', async () => {
    const req = makeRequest({
      tournamentId: 'tourn_1',
      username: 'darkwing',
      teamUrl: 'not-a-url',
    })
    const res = await POST(req, ctx)
    expect(res.status).toBe(400)
  })

  it('returns 404 when the league does not exist', async () => {
    vi.mocked(getLeague).mockResolvedValueOnce(null)
    const req = makeRequest({
      tournamentId: 'tourn_1',
      username: 'darkwing',
      teamUrl: 'https://hcunits.net/teams/42/',
    })
    const res = await POST(req, ctx)
    expect(res.status).toBe(404)
  })

  it('returns 404 when the tournament does not exist', async () => {
    const req = makeRequest({
      tournamentId: 'nonexistent',
      username: 'darkwing',
      teamUrl: 'https://hcunits.net/teams/42/',
    })
    const res = await POST(req, ctx)
    expect(res.status).toBe(404)
  })

  it('returns 404 when the player is not in the tournament', async () => {
    const req = makeRequest({
      tournamentId: 'tourn_1',
      username: 'unknown_user',
      teamUrl: 'https://hcunits.net/teams/42/',
    })
    const res = await POST(req, ctx)
    expect(res.status).toBe(404)
  })

  it('returns 400 when required fields are missing', async () => {
    const req = makeRequest({ tournamentId: 'tourn_1' })
    const res = await POST(req, ctx)
    expect(res.status).toBe(400)
  })
})
