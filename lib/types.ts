export interface Player {
  username: string
  pos: number
  wins: number
  losses?: number   // absent when hcunits.net omits the L column
  points?: number   // game points scored in this tournament
  owp?: number      // opponent win %
  oowp?: number     // opponent's opponent win %
  team?: string     // URL de hcunits.net/teams/...
}

export interface Tournament {
  id: string
  name: string
  format?: string   // e.g. "Silver Pulp", "Golden Age" — from hcunits.net Format section
  date: string      // ISO 8601 when scraped from event page
  url: string
  players: Player[]
}

export interface League {
  id: string
  name: string
  game: string // 'heroclix' por ahora
  keyHash: string // bcrypt hash de la clave admin
  ptsConfig: number[] // [10, 7, 5, 3, 2, 1, 0, 0]
  tournaments: Tournament[]
  createdAt: string
}

/**
 * Shallow type guard for League. Validates top-level fields only.
 * Does not validate the shape of individual Tournament entries inside tournaments[].
 */
export function isLeague(obj: unknown): obj is League {
  if (typeof obj !== 'object' || obj === null) return false
  const l = obj as Record<string, unknown>
  return (
    typeof l.id === 'string' &&
    typeof l.name === 'string' &&
    typeof l.game === 'string' &&
    typeof l.keyHash === 'string' &&
    Array.isArray(l.ptsConfig) &&
    Array.isArray(l.tournaments) &&
    typeof l.createdAt === 'string'
  )
}
