import { kv } from '@vercel/kv'
import { unstable_noStore as noStore } from 'next/cache'
import type { League } from './types'

// ─── In-memory fallback for local dev without real KV credentials ─────────────
// Next.js dev mode compiles lib/kv.ts into each bundle (Route Handlers and
// Server Components) as separate module instances, so module-level Maps are
// isolated per bundle. globalThis gives a single shared Map for the whole process.
const g = globalThis as typeof globalThis & {
  __kvMemStore?: Map<string, League>
  __kvMemNames?: Map<string, string>
}
if (!g.__kvMemStore) g.__kvMemStore = new Map<string, League>()
if (!g.__kvMemNames) g.__kvMemNames = new Map<string, string>()

const memStore = g.__kvMemStore
const memNames = g.__kvMemNames // liganame:{slug} → league id

function kvConfigured(): boolean {
  if (process.env.NODE_ENV === 'test') return true
  return (process.env.KV_REST_API_URL ?? '').startsWith('https://')
}

if (!kvConfigured()) {
  console.warn(
    '\n[kv] WARNING: KV_REST_API_URL not configured.\n' +
    '     Using in-memory store — data will NOT persist between restarts.\n' +
    '     Run `vercel dev` or add real credentials to .env.local for persistence.\n'
  )
}

// ─── League CRUD ──────────────────────────────────────────────────────────────

export async function getLeague(id: string): Promise<League | null> {
  noStore()
  if (!kvConfigured()) return memStore.get(`league:${id}`) ?? null
  const data = await kv.get<League>(`league:${id}`)
  return data ?? null
}

export async function saveLeague(league: League): Promise<void> {
  if (!kvConfigured()) { memStore.set(`league:${league.id}`, league); return }
  await kv.set(`league:${league.id}`, league)
}

// ─── Name index (for unique-name lookup) ─────────────────────────────────────

function nameKey(name: string): string {
  return `liganame:${name.trim().toLowerCase()}`
}

export async function registerLeagueName(name: string, id: string): Promise<void> {
  const key = nameKey(name)
  if (!kvConfigured()) { memNames.set(key, id); return }
  await kv.set(key, id)
}

export async function findLeagueIdByName(name: string): Promise<string | null> {
  const key = nameKey(name)
  if (!kvConfigured()) return memNames.get(key) ?? null
  const id = await kv.get<string>(key)
  return id ?? null
}
