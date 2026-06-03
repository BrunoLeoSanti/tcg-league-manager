import * as cheerio from 'cheerio'
import type { Tournament, Player } from './types'

const VALID_HOSTS = ['hcunits.net', 'www.hcunits.net']

// /events/7430/ → /events/7430/standings/  (other URLs unchanged)
function normalizeStandingsUrl(url: string): string {
  try {
    const parsed = new URL(url)
    if (/^\/events\/[^/]+\/?$/.test(parsed.pathname)) {
      parsed.pathname = parsed.pathname.replace(/\/?$/, '/') + 'standings/'
      return parsed.toString()
    }
  } catch { /* fall through */ }
  return url
}

// Extract the last non-empty path segment of a URL.
// /users/john-doe-123/ → "john-doe-123"
function slugFromHref(href: string): string {
  return href.split('/').filter(Boolean).pop() ?? ''
}

// Resolve a potentially relative hcunits.net href to a full URL.
function absoluteHcunitsUrl(href: string): string {
  if (href.startsWith('http')) return href
  return `https://hcunits.net${href.startsWith('/') ? '' : '/'}${href}`
}

// Detect column indices from <thead> headers.
// Supports both the old separate-column format (W / L / OWP / OOWP)
// and the real hcunits.net format (W-L combined / SoS combined).
// Falls back to content-pattern detection for unrecognised headers.
function detectColumns($: cheerio.CheerioAPI): {
  pos: number; player: number
  record: number    // combined "W-L" column  → "3-0"
  wins: number      // separate W column
  losses: number    // separate L column
  sos: number       // combined SoS column   → "50.0% / 66.1%"
  owp: number       // separate OWP column
  oowp: number      // separate OOWP column
  points: number
} {
  const hmap: Record<string, number> = {}
  $('table thead tr').first().find('th').each((i, el) => {
    hmap[$(el).text().trim().toLowerCase()] = i
  })

  function exact(candidates: string[]): number {
    for (const c of candidates) if (c in hmap) return hmap[c]
    return -1
  }

  const posIdx    = exact(['', '#', 'place', 'rank', 'pos'])
  const playerIdx = exact(['player', 'name'])

  const cols = {
    pos:    posIdx    >= 0 ? posIdx    : 0,
    player: playerIdx >= 0 ? playerIdx : 1,
    record: exact(['w-l', 'w/l', 'record', 'wl']),
    wins:   exact(['w', 'wins']),
    losses: exact(['l', 'losses', 'loss']),
    sos:    exact(['sos', 'strength of schedule', 'tiebreakers']),
    owp:    exact(['owp']),
    oowp:   exact(['oowp']),
    points: exact(['pts', 'points', 'score']),
  }

  // Content-based fallback: inspect first data row to detect combined columns
  if (cols.record < 0 || cols.sos < 0) {
    $('table tbody tr').first().find('td').each((i, cell) => {
      const text = $(cell).text().trim()
      if (cols.record < 0 && /^\d+-\d+(-\d+)?$/.test(text)) cols.record = i
      if (cols.sos    < 0 && /\d+\.\d+%\s*\/\s*\d+\.\d+%/.test(text)) cols.sos = i
    })
  }

  return cols
}

// Extract player-page URLs (/events/{id}/players/{pid}/) from the standings table.
// Returns one URL per tbody row, empty string when the row has no such link.
function extractPlayerPageUrls($: cheerio.CheerioAPI): string[] {
  const urls: string[] = []
  $('table tbody tr').each((_i, row) => {
    const href = $(row).find('a[href*="/players/"]').first().attr('href')
    urls.push(href ? absoluteHcunitsUrl(href) : '')
  })
  return urls
}

// Fetch an individual player-event page and extract:
//   - username: slug from the /users/<slug>/ link (stable identifier)
//   - points:   the "Score" value from the <dt>Score</dt><dd>…</dd> block
async function fetchPlayerDetail(url: string): Promise<{ username?: string; points?: number }> {
  if (!url) return {}
  try {
    const res = await fetch(url)
    if (!res.ok) return {}
    const $ = cheerio.load(await res.text())

    // Stable username from /users/<slug>/ — must be exactly one segment after /users/,
    // so /users/me/teams/ (nav link) is rejected while /users/Leoaquinowb/ is accepted.
    const PROFILE_RE = /^\/users\/([^/]+)\/?$/
    let username: string | undefined
    $('a[href*="/users/"]').each((_i, el) => {
      if (username) return false  // already found
      const href = $(el).attr('href') ?? ''
      const match = PROFILE_RE.exec(href)
      if (match && match[1] !== 'me') username = match[1]
    })

    // Score from the <dt>Score</dt> definition list
    let points: number | undefined
    $('dt').each((_i, dt) => {
      if ($(dt).text().trim().toLowerCase() === 'score') {
        const val = parseFloat($(dt).next('dd').text().trim())
        if (!isNaN(val)) points = val
      }
    })

    return { username, points }
  } catch {
    return {}
  }
}

export function parseHcunitsHtml(html: string, url: string): Omit<Tournament, 'id'> {
  const $ = cheerio.load(html)

  const name =
    $('h1').first().text().trim() ||
    $('title').text().trim() ||
    'Unknown Tournament'

  const dateText =
    $('time').first().attr('datetime') ||
    $('time').first().text().trim() ||
    $('[class*="date"]').first().text().trim() ||
    ''

  const cols = detectColumns($)
  const players: Player[] = []

  $('table tbody tr').each((_i, row) => {
    const cells = $(row).find('td')
    if (cells.length < 2) return

    const pos = parseInt($(cells[cols.pos]).text().trim(), 10)
    const playerCell = $(cells[cols.player])

    // On the real hcunits.net standings page the player cell links to
    // /events/{id}/players/{pid}/ — there is no /users/ link here.
    // scrapeHcunits will override the username with the stable slug fetched
    // from the individual player page.  For offline/test HTML that does
    // include /users/ links we still prefer the slug.
    const userLink = playerCell.find('a[href*="/users/"]')
    let username: string
    if (userLink.length) {
      const slug = slugFromHref(userLink.attr('href') ?? '')
      username = slug || userLink.text().trim()
    } else {
      username = playerCell.find('a').first().text().trim() || playerCell.text().trim()
    }

    // ── Wins and losses ──────────────────────────────────────────────────────
    let wins = 0
    let losses: number | undefined

    if (cols.record >= 0) {
      // Combined "W-L" format: "3-0"
      const m = $(cells[cols.record]).text().trim().match(/^(\d+)-(\d+)/)
      if (m) { wins = parseInt(m[1]); losses = parseInt(m[2]) }
    } else if (cols.wins >= 0) {
      const w = parseInt($(cells[cols.wins]).text().trim(), 10)
      wins = isNaN(w) ? 0 : w
      if (cols.losses >= 0) {
        const l = parseInt($(cells[cols.losses]).text().trim(), 10)
        if (!isNaN(l)) losses = l
      }
    }

    // ── OWP and OOWP ─────────────────────────────────────────────────────────
    let owp: number | undefined
    let oowp: number | undefined

    if (cols.sos >= 0) {
      // Combined "SoS" format: "50.0% / 66.1%"
      const m = $(cells[cols.sos]).text().trim().match(/([\d.]+)%\s*\/\s*([\d.]+)%/)
      if (m) {
        owp  = parseFloat(m[1]) / 100
        oowp = parseFloat(m[2]) / 100
      }
    } else {
      if (cols.owp >= 0) {
        const v = parseFloat($(cells[cols.owp]).text().trim())
        // Accept both decimal (0.667) and percentage (66.7%) representations
        if (!isNaN(v)) owp = v <= 1 ? v : v / 100
      }
      if (cols.oowp >= 0) {
        const v = parseFloat($(cells[cols.oowp]).text().trim())
        if (!isNaN(v)) oowp = v <= 1 ? v : v / 100
      }
    }

    // ── Game points ──────────────────────────────────────────────────────────
    let points: number | undefined
    if (cols.points >= 0) {
      const v = parseFloat($(cells[cols.points]).text().trim())
      if (!isNaN(v)) points = v
    }

    if (!username || isNaN(pos)) return

    // Store team URLs as absolute so the UI link and isValidTeamUrl both work.
    const teamHref = playerCell.find('a[href*="/teams/"]').attr('href')
    const teamUrl  = teamHref ? absoluteHcunitsUrl(teamHref) : undefined

    players.push({
      pos,
      username,
      wins,
      ...(losses  !== undefined ? { losses }  : {}),
      ...(points  !== undefined ? { points }  : {}),
      ...(owp     !== undefined ? { owp }     : {}),
      ...(oowp    !== undefined ? { oowp }    : {}),
      ...(teamUrl               ? { team: teamUrl } : {}),
    })
  })

  if (players.length === 0) {
    throw new Error(`No players found in standings table at ${url}`)
  }

  return { name, date: dateText, url, players }
}

// Parse the event landing page (/events/{id}/) for tournament metadata.
// Uses JSON-LD for name and date (most reliable), falls back to HTML elements.
// Format comes from the <dt>Type</dt> definition list section.
export function parseEventPage(html: string): { name: string; date: string; format?: string } {
  const $ = cheerio.load(html)

  let name = ''
  let date = ''
  let format: string | undefined

  // JSON-LD structured data is the cleanest source for name and startDate
  const jsonLdText = $('script[type="application/ld+json"]').first().text()
  if (jsonLdText) {
    try {
      const data = JSON.parse(jsonLdText) as Record<string, unknown>
      if (typeof data.name === 'string')      name = data.name
      if (typeof data.startDate === 'string') date = data.startDate
    } catch { /* ignore malformed JSON-LD */ }
  }

  // Fallbacks
  if (!name) name = $('#mainContentTitle').text().trim()
  if (!date) date = $('#eventHeaderDate').text().trim()

  // Format from the "Type" row in the Format section
  $('dt').each((_i, el) => {
    if ($(el).text().trim() === 'Type') {
      const val = $(el).next('dd').text().trim()
      if (val) format = val
    }
  })

  return { name, date, format }
}

export async function scrapeHcunits(url: string): Promise<Omit<Tournament, 'id'>> {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    throw new Error(`Invalid URL: ${url}`)
  }

  if (!VALID_HOSTS.includes(parsed.hostname)) {
    throw new Error(`URL must be from hcunits.net, got: ${parsed.hostname}`)
  }

  const normalized = normalizeStandingsUrl(url)
  const standingsRes = await fetch(normalized)
  if (!standingsRes.ok) {
    throw new Error(`Failed to fetch ${normalized}: HTTP ${standingsRes.status}`)
  }

  const standingsHtml = await standingsRes.text()
  const standingsData = parseHcunitsHtml(standingsHtml, normalized)

  // Extract player-page URLs from already-fetched HTML (no extra request)
  const $ = cheerio.load(standingsHtml)
  const playerPageUrls = extractPlayerPageUrls($)

  // Derive event-page URL: /events/7430/standings/ → /events/7430/
  const eventUrl = normalized.replace(/standings\/$/, '')

  // Fetch event page and all player pages in parallel
  const [eventHtml, playerDetails] = await Promise.all([
    fetch(eventUrl).then(r => r.ok ? r.text() : '').catch(() => ''),
    Promise.all(playerPageUrls.map(fetchPlayerDetail)),
  ])

  const eventMeta = parseEventPage(eventHtml)

  const enrichedPlayers = standingsData.players.map((p, i) => {
    const detail = playerDetails[i] ?? {}
    return {
      ...p,
      ...(detail.username             ? { username: detail.username } : {}),
      ...(detail.points !== undefined ? { points:   detail.points }  : {}),
    }
  })

  return {
    name:    eventMeta.name || standingsData.name,
    date:    eventMeta.date || standingsData.date,
    url:     normalized,
    ...(eventMeta.format ? { format: eventMeta.format } : {}),
    players: enrichedPlayers,
  }
}
