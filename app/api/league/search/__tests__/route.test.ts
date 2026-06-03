import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

vi.mock('@/lib/kv', () => ({
  findLeagueIdByName: vi.fn(),
}))

import { GET } from '../route'
import { findLeagueIdByName } from '@/lib/kv'

function makeRequest(name?: string): NextRequest {
  const url = name
    ? `http://localhost/api/league/search?name=${encodeURIComponent(name)}`
    : 'http://localhost/api/league/search'
  return new NextRequest(url)
}

beforeEach(() => vi.clearAllMocks())

describe('GET /api/league/search', () => {
  it('returns the league id when name is found', async () => {
    vi.mocked(findLeagueIdByName).mockResolvedValueOnce('liga_abc123')
    const res = await GET(makeRequest('Liga Boedo S1'))
    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.id).toBe('liga_abc123')
  })

  it('returns 404 when name is not found', async () => {
    vi.mocked(findLeagueIdByName).mockResolvedValueOnce(null)
    const res = await GET(makeRequest('Unknown League'))
    expect(res.status).toBe(404)
  })

  it('returns 400 when name param is missing', async () => {
    const res = await GET(makeRequest())
    expect(res.status).toBe(400)
  })

  it('searches with the provided name (case handling delegated to kv layer)', async () => {
    vi.mocked(findLeagueIdByName).mockResolvedValueOnce('liga_abc123')
    await GET(makeRequest('Copa Verano'))
    expect(findLeagueIdByName).toHaveBeenCalledWith('Copa Verano')
  })
})
