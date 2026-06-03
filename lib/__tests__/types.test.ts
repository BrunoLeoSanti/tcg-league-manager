import { isLeague } from '../types'

const validLeague = {
  id: 'abc123',
  name: 'Summer Cup',
  game: 'heroclix',
  keyHash: '$2b$10$somehashvalue',
  ptsConfig: [10, 7, 5, 3, 2, 1, 0, 0],
  tournaments: [],
  createdAt: '2026-06-01T00:00:00Z',
}

describe('isLeague', () => {
  it('returns true for a valid League object', () => {
    expect(isLeague(validLeague)).toBe(true)
  })

  it('returns false when id is missing', () => {
    const { id: _omit, ...rest } = validLeague
    expect(isLeague(rest)).toBe(false)
  })

  it('returns false when name is missing', () => {
    const { name: _omit, ...rest } = validLeague
    expect(isLeague(rest)).toBe(false)
  })

  it('returns false when game is missing', () => {
    const { game: _omit, ...rest } = validLeague
    expect(isLeague(rest)).toBe(false)
  })

  it('returns false when keyHash is missing', () => {
    const { keyHash: _omit, ...rest } = validLeague
    expect(isLeague(rest)).toBe(false)
  })

  it('returns false when ptsConfig is not an array', () => {
    expect(isLeague({ ...validLeague, ptsConfig: null })).toBe(false)
  })

  it('returns false when tournaments is not an array', () => {
    expect(isLeague({ ...validLeague, tournaments: null })).toBe(false)
  })

  it('returns false when createdAt is wrong type', () => {
    expect(isLeague({ ...validLeague, createdAt: 123 })).toBe(false)
  })

  it('returns false for null', () => {
    expect(isLeague(null)).toBe(false)
  })

  it('returns false for non-object', () => {
    expect(isLeague('string')).toBe(false)
  })
})
