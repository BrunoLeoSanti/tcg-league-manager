import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'
import type { League, Tournament } from '@/lib/types'

vi.mock('bcryptjs', () => ({
  default: {
    hash: vi.fn(),
    compare: vi.fn(),
  },
}))

vi.mock('@/lib/kv', () => ({
  getLeague: vi.fn(),
  saveLeague: vi.fn().mockResolvedValue(undefined),
}))

vi.mock('@/lib/scraper', () => ({
  scrapeHcunits: vi.fn(),
}))

vi.mock('nanoid', () => ({
  nanoid: vi.fn().mockReturnValue('tourn0001'),
}))

import { GET, PATCH, DELETE } from '../route'
import { getLeague, saveLeague } from '@/lib/kv'
import { scrapeHcunits } from '@/lib/scraper'
import bcrypt from 'bcryptjs'

const mockLeague: League = {
  id: 'liga_test',
  name: 'Test League',
  game: 'heroclix',
  keyHash: '$2b$10$storedHash',
  ptsConfig: [10, 7, 5, 3, 2, 1, 0, 0],
  tournaments: [],
  createdAt: '2026-06-01T00:00:00Z',
}

const ctx = { params: { id: 'liga_test' } }

function makeRequest(method: string, body?: object): NextRequest {
  return new NextRequest('http://localhost/api/league/liga_test', {
    method,
    body: body ? JSON.stringify(body) : undefined,
    headers: { 'Content-Type': 'application/json' },
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(getLeague).mockResolvedValue({ ...mockLeague, tournaments: [] })
})

// ─── GET ───────────────────────────────────────────────────────────────────

describe('GET /api/league/[id]', () => {
  it('returns league data without keyHash', async () => {
    const res = await GET(makeRequest('GET'), ctx)
    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.id).toBe('liga_test')
    expect(data.name).toBe('Test League')
    expect(data).not.toHaveProperty('keyHash')
  })

  it('returns 404 when the league does not exist', async () => {
    vi.mocked(getLeague).mockResolvedValueOnce(null)
    const res = await GET(makeRequest('GET'), ctx)
    expect(res.status).toBe(404)
  })
})

// ─── PATCH ─────────────────────────────────────────────────────────────────

describe('PATCH /api/league/[id] — add tournament', () => {
  const scrapedTournament = {
    name: 'Round 1',
    date: '2026-05-15',
    url: 'https://hcunits.net/tournaments/99/',
    players: [{ username: 'darkwing', pos: 1, wins: 5, losses: 0 }],
  }

  beforeEach(() => {
    vi.mocked(bcrypt.compare).mockResolvedValue(true as never)
    vi.mocked(scrapeHcunits).mockResolvedValue(scrapedTournament)
  })

  it('returns 201 with the scraped tournament including a nanoid id', async () => {
    const req = makeRequest('PATCH', {
      tournamentUrl: 'https://hcunits.net/tournaments/99/',
      keyPlain: 'secret',
    })
    const res = await PATCH(req, ctx)
    expect(res.status).toBe(201)
    const data = await res.json()
    expect(data.id).toBe('tourn0001')
    expect(data.players).toHaveLength(1)
    expect(data.name).toBe('Round 1')
  })

  it('calls scrapeHcunits with the provided tournamentUrl', async () => {
    const req = makeRequest('PATCH', {
      tournamentUrl: 'https://hcunits.net/tournaments/99/',
      keyPlain: 'secret',
    })
    await PATCH(req, ctx)
    expect(scrapeHcunits).toHaveBeenCalledWith('https://hcunits.net/tournaments/99/')
  })

  it('persists the tournament to the league', async () => {
    const req = makeRequest('PATCH', {
      tournamentUrl: 'https://hcunits.net/tournaments/99/',
      keyPlain: 'secret',
    })
    await PATCH(req, ctx)
    const saved = vi.mocked(saveLeague).mock.calls[0][0]
    expect(saved.tournaments).toHaveLength(1)
    expect(saved.tournaments[0].id).toBe('tourn0001')
  })

  it('verifies the key with bcrypt.compare against keyHash', async () => {
    const req = makeRequest('PATCH', {
      tournamentUrl: 'https://hcunits.net/tournaments/99/',
      keyPlain: 'secret',
    })
    await PATCH(req, ctx)
    expect(bcrypt.compare).toHaveBeenCalledWith('secret', '$2b$10$storedHash')
  })

  it('returns 401 when key is wrong', async () => {
    vi.mocked(bcrypt.compare).mockResolvedValue(false as never)
    const req = makeRequest('PATCH', {
      tournamentUrl: 'https://hcunits.net/tournaments/99/',
      keyPlain: 'wrong',
    })
    const res = await PATCH(req, ctx)
    expect(res.status).toBe(401)
  })

  it('returns 400 when tournamentUrl is missing', async () => {
    const req = makeRequest('PATCH', { keyPlain: 'secret' })
    const res = await PATCH(req, ctx)
    expect(res.status).toBe(400)
  })

  it('returns 400 when keyPlain is missing', async () => {
    const req = makeRequest('PATCH', { tournamentUrl: 'https://hcunits.net/tournaments/99/' })
    const res = await PATCH(req, ctx)
    expect(res.status).toBe(400)
  })

  it('returns 404 when league does not exist', async () => {
    vi.mocked(getLeague).mockResolvedValueOnce(null)
    const req = makeRequest('PATCH', {
      tournamentUrl: 'https://hcunits.net/tournaments/99/',
      keyPlain: 'secret',
    })
    const res = await PATCH(req, ctx)
    expect(res.status).toBe(404)
  })
})

// ─── DELETE ────────────────────────────────────────────────────────────────

describe('DELETE /api/league/[id] — remove tournament', () => {
  const existingTournament: Tournament = {
    id: 'tourn_abc',
    name: 'Round 1',
    date: '2026-05-15',
    url: 'https://hcunits.net/tournaments/1/',
    players: [],
  }

  beforeEach(() => {
    vi.mocked(bcrypt.compare).mockResolvedValue(true as never)
    vi.mocked(getLeague).mockResolvedValue({
      ...mockLeague,
      tournaments: [existingTournament],
    })
  })

  it('removes the tournament, saves, and returns ok', async () => {
    const req = makeRequest('DELETE', { tournamentId: 'tourn_abc', keyPlain: 'secret' })
    const res = await DELETE(req, ctx)
    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.ok).toBe(true)
    const saved = vi.mocked(saveLeague).mock.calls[0][0]
    expect(saved.tournaments).toHaveLength(0)
  })

  it('verifies key with bcrypt.compare', async () => {
    const req = makeRequest('DELETE', { tournamentId: 'tourn_abc', keyPlain: 'secret' })
    await DELETE(req, ctx)
    expect(bcrypt.compare).toHaveBeenCalledWith('secret', '$2b$10$storedHash')
  })

  it('returns 401 when key is wrong', async () => {
    vi.mocked(bcrypt.compare).mockResolvedValue(false as never)
    const req = makeRequest('DELETE', { tournamentId: 'tourn_abc', keyPlain: 'wrong' })
    const res = await DELETE(req, ctx)
    expect(res.status).toBe(401)
  })

  it('returns 404 when tournament does not exist', async () => {
    const req = makeRequest('DELETE', { tournamentId: 'nonexistent', keyPlain: 'secret' })
    const res = await DELETE(req, ctx)
    expect(res.status).toBe(404)
  })

  it('returns 400 when tournamentId is missing', async () => {
    const req = makeRequest('DELETE', { keyPlain: 'secret' })
    const res = await DELETE(req, ctx)
    expect(res.status).toBe(400)
  })

  it('returns 404 when league does not exist', async () => {
    vi.mocked(getLeague).mockResolvedValueOnce(null)
    const req = makeRequest('DELETE', { tournamentId: 'tourn_abc', keyPlain: 'secret' })
    const res = await DELETE(req, ctx)
    expect(res.status).toBe(404)
  })
})
