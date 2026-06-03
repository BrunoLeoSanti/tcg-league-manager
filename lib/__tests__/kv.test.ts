import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@vercel/kv', () => ({
  kv: {
    get: vi.fn(),
    set: vi.fn(),
  },
}))

import { kv } from '@vercel/kv'
import { getLeague, saveLeague, findLeagueIdByName, registerLeagueName } from '../kv'
import type { League } from '../types'

const mockLeague: League = {
  id: 'test-id',
  name: 'Test League',
  game: 'heroclix',
  keyHash: '$2b$10$somehashvalue',
  ptsConfig: [10, 7, 5, 3, 2, 1, 0, 0],
  tournaments: [],
  createdAt: '2026-06-01T00:00:00Z',
}

beforeEach(() => vi.clearAllMocks())

describe('getLeague', () => {
  it('returns the league when found', async () => {
    vi.mocked(kv.get).mockResolvedValueOnce(mockLeague)
    const result = await getLeague('test-id')
    expect(result).toEqual(mockLeague)
    expect(kv.get).toHaveBeenCalledWith('league:test-id')
  })

  it('returns null when not found', async () => {
    vi.mocked(kv.get).mockResolvedValueOnce(null)
    const result = await getLeague('missing')
    expect(result).toBeNull()
    expect(kv.get).toHaveBeenCalledWith('league:missing')
  })
})

describe('saveLeague', () => {
  it('saves under league:{id} key', async () => {
    vi.mocked(kv.set).mockResolvedValueOnce(undefined)
    await saveLeague(mockLeague)
    expect(kv.set).toHaveBeenCalledWith('league:test-id', mockLeague)
  })
})

describe('registerLeagueName', () => {
  it('stores name index under liganame:{normalized} key', async () => {
    vi.mocked(kv.set).mockResolvedValueOnce(undefined)
    await registerLeagueName('Liga Boedo S1', 'liga_abc123')
    expect(kv.set).toHaveBeenCalledWith('liganame:liga boedo s1', 'liga_abc123')
  })

  it('normalizes to lowercase and trims whitespace', async () => {
    vi.mocked(kv.set).mockResolvedValueOnce(undefined)
    await registerLeagueName('  COPA VERANO  ', 'liga_xyz')
    expect(kv.set).toHaveBeenCalledWith('liganame:copa verano', 'liga_xyz')
  })
})

describe('findLeagueIdByName', () => {
  it('returns the league id when name is registered', async () => {
    vi.mocked(kv.get).mockResolvedValueOnce('liga_abc123')
    const id = await findLeagueIdByName('Liga Boedo S1')
    expect(id).toBe('liga_abc123')
    expect(kv.get).toHaveBeenCalledWith('liganame:liga boedo s1')
  })

  it('is case-insensitive', async () => {
    vi.mocked(kv.get).mockResolvedValueOnce('liga_abc123')
    await findLeagueIdByName('LIGA BOEDO S1')
    expect(kv.get).toHaveBeenCalledWith('liganame:liga boedo s1')
  })

  it('returns null when name is not registered', async () => {
    vi.mocked(kv.get).mockResolvedValueOnce(null)
    const id = await findLeagueIdByName('Unknown')
    expect(id).toBeNull()
  })
})
