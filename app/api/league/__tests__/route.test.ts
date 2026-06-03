import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

vi.mock('bcryptjs', () => ({
  default: {
    hash: vi.fn().mockResolvedValue('$2b$10$mockedhash'),
    compare: vi.fn(),
  },
}))

vi.mock('@/lib/kv', () => ({
  saveLeague: vi.fn().mockResolvedValue(undefined),
  getLeague: vi.fn(),
  findLeagueIdByName: vi.fn().mockResolvedValue(null),   // no duplicate by default
  registerLeagueName: vi.fn().mockResolvedValue(undefined),
}))

vi.mock('nanoid', () => ({
  nanoid: vi.fn().mockReturnValue('abc1234567'),
}))

import { POST } from '../route'
import { saveLeague, findLeagueIdByName, registerLeagueName } from '@/lib/kv'
import bcrypt from 'bcryptjs'

function makeRequest(body: object): NextRequest {
  return new NextRequest('http://localhost/api/league', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json' },
  })
}

beforeEach(() => vi.clearAllMocks())

describe('POST /api/league', () => {
  beforeEach(() => {
    vi.mocked(findLeagueIdByName).mockResolvedValue(null)
  })

  it('returns 201 with id (liga_ prefix), name, game — no keyHash', async () => {
    const req = makeRequest({ name: 'Summer Cup', game: 'heroclix', key: 'secret123', ptsConfig: [10, 7, 5] })
    const res = await POST(req)
    expect(res.status).toBe(201)
    const data = await res.json()
    expect(data.id).toBe('liga_abc1234567')
    expect(data.name).toBe('Summer Cup')
    expect(data.game).toBe('heroclix')
    expect(data).not.toHaveProperty('keyHash')
  })

  it('hashes the key with bcrypt (10 rounds) before saving', async () => {
    const req = makeRequest({ name: 'Cup', game: 'heroclix', key: 'mypassword', ptsConfig: [10] })
    await POST(req)
    expect(bcrypt.hash).toHaveBeenCalledWith('mypassword', 10)
    const saved = vi.mocked(saveLeague).mock.calls[0][0]
    expect(saved.keyHash).toBe('$2b$10$mockedhash')
  })

  it('registers the league name after successful creation', async () => {
    const req = makeRequest({ name: 'Copa Verano', game: 'heroclix', key: 'pass1234', ptsConfig: [10] })
    await POST(req)
    expect(registerLeagueName).toHaveBeenCalledWith('Copa Verano', 'liga_abc1234567')
  })

  it('returns 409 when a league with that name already exists', async () => {
    vi.mocked(findLeagueIdByName).mockResolvedValueOnce('liga_existing')
    const req = makeRequest({ name: 'Summer Cup', game: 'heroclix', key: 'secret123', ptsConfig: [10] })
    const res = await POST(req)
    expect(res.status).toBe(409)
    const data = await res.json()
    expect(data.error).toMatch(/nombre/i)
  })

  it('name conflict check is case-insensitive', async () => {
    vi.mocked(findLeagueIdByName).mockResolvedValueOnce('liga_existing')
    const req = makeRequest({ name: 'SUMMER CUP', game: 'heroclix', key: 'secret123', ptsConfig: [10] })
    const res = await POST(req)
    expect(res.status).toBe(409)
  })

  it('returns 400 when name is missing', async () => {
    const res = await POST(makeRequest({ game: 'heroclix', key: 'secret123', ptsConfig: [10] }))
    expect(res.status).toBe(400)
  })

  it('returns 400 when key is shorter than 4 characters', async () => {
    const res = await POST(makeRequest({ name: 'Cup', game: 'heroclix', key: 'ab', ptsConfig: [10] }))
    expect(res.status).toBe(400)
  })

  it('returns 400 when ptsConfig is missing or not an array', async () => {
    const res = await POST(makeRequest({ name: 'Cup', game: 'heroclix', key: 'secret123' }))
    expect(res.status).toBe(400)
  })
})
