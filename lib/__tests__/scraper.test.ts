import { parseHcunitsHtml, parseEventPage, scrapeHcunits } from '../scraper'

// ─── Fixtures ──────────────────────────────────────────────────────────────────

// Old format with explicit W / L columns and /users/ slugs in player cell.
// Kept to verify backward compatibility.
const VALID_HTML = `
<html>
<head><title>Summer Heroclix Open | HCUnits</title></head>
<body>
  <h1>Summer Heroclix Open</h1>
  <span class="tournament-date">2026-05-15</span>
  <table>
    <thead>
      <tr><th>Place</th><th>Player</th><th>W</th><th>L</th></tr>
    </thead>
    <tbody>
      <tr>
        <td>1</td>
        <td><a href="/users/darkwing">darkwing</a></td>
        <td>5</td>
        <td>0</td>
      </tr>
      <tr>
        <td>2</td>
        <td><a href="/users/pepito">pepito</a> (<a href="/teams/42">Alpha Squad</a>)</td>
        <td>4</td>
        <td>1</td>
      </tr>
      <tr>
        <td>3</td>
        <td><a href="/users/marta">marta</a></td>
        <td>3</td>
        <td>2</td>
      </tr>
    </tbody>
  </table>
</body>
</html>
`

// Real hcunits.net format: combined W-L column and combined SoS (OWP/OOWP) column.
// Player cell links to /events/{id}/players/{pid}/ — no /users/ slug here.
// Score is only available on the individual player page.
const HCUNITS_STANDINGS_HTML = `
<html>
<head><title>Regional Open | HCUnits</title></head>
<body>
  <h1>Regional Open</h1>
  <table>
    <thead>
      <tr>
        <th></th>
        <th>Player</th>
        <th>W-L</th>
        <th>SoS</th>
        <th>Status</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><div>1</div></td>
        <td><a href="/events/123/players/11/">Champ Full Name</a></td>
        <td>5-0</td>
        <td>73.3% / 61.1%</td>
        <td></td>
      </tr>
      <tr>
        <td><div>2</div></td>
        <td><a href="/events/123/players/22/">Runner Full Name</a> (<a href="/teams/77">Beta Force</a>)</td>
        <td>4-1</td>
        <td>66.7% / 58.9%</td>
        <td></td>
      </tr>
    </tbody>
  </table>
</body>
</html>
`

// Player event page for player 11 (champ)
// Includes the real hcunits.net navigation links that appear before the
// profile link, to guard against the '/users/me/teams/' false-positive bug.
const PLAYER_PAGE_CHAMP = `
<html><body>
  <nav>
    <a href="/users/me/teams/">My Teams</a>
    <a href="/users/">All Users</a>
  </nav>
  <a href="/users/champ-slug/">Champ Full Name</a>
  <dl><dt class="col-sm-3">Score</dt><dd class="col-sm-9">900</dd></dl>
  <dl><dt class="col-sm-3">Record</dt><dd class="col-sm-9">5-0</dd></dl>
</body></html>
`

// Player event page for player 22 (runner)
const PLAYER_PAGE_RUNNER = `
<html><body>
  <nav>
    <a href="/users/me/teams/">My Teams</a>
    <a href="/users/">All Users</a>
  </nav>
  <a href="/users/runner-slug/">Runner Full Name</a>
  <dl><dt class="col-sm-3">Score</dt><dd class="col-sm-9">750</dd></dl>
  <dl><dt class="col-sm-3">Record</dt><dd class="col-sm-9">4-1</dd></dl>
</body></html>
`

// Event landing page (hcunits.net/events/{id}/) with JSON-LD + Format section
const EVENT_HTML = `
<html>
<head>
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "Event",
    "name": "300pts Silver Pulp Regional",
    "startDate": "2026-05-31T17:30:00-03:00"
  }
  </script>
</head>
<body>
  <h2 id="mainContentTitle">300pts Silver Pulp Regional</h2>
  <dl>
    <dt>Type</dt>
    <dd><a href="/formats/21/">Silver Pulp</a></dd>
    <dt>Point Limit</dt>
    <dd>300</dd>
  </dl>
</body>
</html>
`

// Minimal event page with no JSON-LD (fallback test)
const EVENT_HTML_NO_JSONLD = `
<html><body>
  <h2 id="mainContentTitle">Plain Event Name</h2>
  <h6 id="eventHeaderDate">Sat, Jun 1</h6>
  <dl><dt>Type</dt><dd>Golden Age</dd></dl>
</body></html>
`

const SOURCE_URL = 'https://hcunits.net/events/123/standings/'
const _EVENT_URL  = 'https://hcunits.net/events/123/'

// ─── parseHcunitsHtml ──────────────────────────────────────────────────────────

describe('parseHcunitsHtml', () => {
  it('extracts the tournament name from h1', () => {
    const result = parseHcunitsHtml(VALID_HTML, SOURCE_URL)
    expect(result.name).toBe('Summer Heroclix Open')
  })

  it('stores the source URL', () => {
    const result = parseHcunitsHtml(VALID_HTML, SOURCE_URL)
    expect(result.url).toBe(SOURCE_URL)
  })

  it('extracts players with correct position, username, wins, losses (old W/L format)', () => {
    const result = parseHcunitsHtml(VALID_HTML, SOURCE_URL)
    expect(result.players).toHaveLength(3)
    expect(result.players[0]).toMatchObject({ pos: 1, username: 'darkwing', wins: 5, losses: 0 })
    expect(result.players[1]).toMatchObject({ pos: 2, username: 'pepito',   wins: 4, losses: 1 })
  })

  it('uses the slug from /users/ profile link as username when present', () => {
    const html = `<html><body><table><tbody>
      <tr><td>1</td><td><a href="/users/john-doe-123">John Doe</a></td><td>3</td><td>0</td></tr>
    </tbody></table></body></html>`
    const result = parseHcunitsHtml(html, SOURCE_URL)
    expect(result.players[0].username).toBe('john-doe-123')
  })

  it('falls back to link text when there is no /users/ link', () => {
    const html = `<html><body><table><tbody>
      <tr><td>1</td><td><a href="/profiles/555">SomeName</a></td><td>2</td><td>1</td></tr>
    </tbody></table></body></html>`
    const result = parseHcunitsHtml(html, SOURCE_URL)
    expect(result.players[0].username).toBe('SomeName')
  })

  it('stores team URL as full absolute URL (old format)', () => {
    const result = parseHcunitsHtml(VALID_HTML, SOURCE_URL)
    expect(result.players[1].team).toBe('https://hcunits.net/teams/42')
  })

  it('leaves team undefined when no team link present', () => {
    const result = parseHcunitsHtml(VALID_HTML, SOURCE_URL)
    expect(result.players[0].team).toBeUndefined()
  })

  it('throws when no players are found', () => {
    const emptyHtml = `<html><body><h1>Empty Event</h1><table><tbody></tbody></table></body></html>`
    expect(() => parseHcunitsHtml(emptyHtml, SOURCE_URL)).toThrow(/no players/i)
  })

  it('falls back to title tag when h1 is absent', () => {
    const html = `<html><head><title>Fallback Tournament | HCUnits</title></head>
      <body><table><tbody>
        <tr><td>1</td><td>user1</td><td>3</td><td>0</td></tr>
      </tbody></table></body></html>`
    const result = parseHcunitsHtml(html, SOURCE_URL)
    expect(result.name).toBe('Fallback Tournament | HCUnits')
  })

  // ── Real hcunits.net format ─────────────────────────────────────────────────

  it('parses W-L combined column ("3-0" format) correctly', () => {
    const result = parseHcunitsHtml(HCUNITS_STANDINGS_HTML, SOURCE_URL)
    expect(result.players[0]).toMatchObject({ pos: 1, wins: 5, losses: 0 })
    expect(result.players[1]).toMatchObject({ pos: 2, wins: 4, losses: 1 })
  })

  it('parses OWP and OOWP from combined SoS column ("50.0% / 66.1%" format)', () => {
    const result = parseHcunitsHtml(HCUNITS_STANDINGS_HTML, SOURCE_URL)
    expect(result.players[0].owp).toBeCloseTo(0.733)
    expect(result.players[0].oowp).toBeCloseTo(0.611)
    expect(result.players[1].owp).toBeCloseTo(0.667)
    expect(result.players[1].oowp).toBeCloseTo(0.589)
  })

  it('does not set points on the player when only standings HTML is parsed (Score is on player page)', () => {
    const result = parseHcunitsHtml(HCUNITS_STANDINGS_HTML, SOURCE_URL)
    expect(result.players[0].points).toBeUndefined()
    expect(result.players[1].points).toBeUndefined()
  })

  it('uses the display name as fallback username when no /users/ link in player cell', () => {
    const result = parseHcunitsHtml(HCUNITS_STANDINGS_HTML, SOURCE_URL)
    expect(result.players[0].username).toBe('Champ Full Name')
  })

  it('stores team URL from real format player cell', () => {
    const result = parseHcunitsHtml(HCUNITS_STANDINGS_HTML, SOURCE_URL)
    expect(result.players[1].team).toBe('https://hcunits.net/teams/77')
  })
})

// ─── parseEventPage ────────────────────────────────────────────────────────────

describe('parseEventPage', () => {
  it('extracts name and ISO date from JSON-LD', () => {
    const result = parseEventPage(EVENT_HTML)
    expect(result.name).toBe('300pts Silver Pulp Regional')
    expect(result.date).toBe('2026-05-31T17:30:00-03:00')
  })

  it('extracts format from the Type definition list', () => {
    const result = parseEventPage(EVENT_HTML)
    expect(result.format).toBe('Silver Pulp')
  })

  it('falls back to h2 and eventHeaderDate when JSON-LD is absent', () => {
    const result = parseEventPage(EVENT_HTML_NO_JSONLD)
    expect(result.name).toBe('Plain Event Name')
    expect(result.date).toBe('Sat, Jun 1')
    expect(result.format).toBe('Golden Age')
  })

  it('returns empty strings and no format for empty HTML', () => {
    const result = parseEventPage('')
    expect(result.name).toBe('')
    expect(result.date).toBe('')
    expect(result.format).toBeUndefined()
  })
})

// ─── scrapeHcunits ─────────────────────────────────────────────────────────────

describe('scrapeHcunits — URL handling', () => {
  it('normalizes /events/{id}/ to /events/{id}/standings/ before fetching', async () => {
    const mockFetch = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(VALID_HTML, { status: 200 }))  // standings
      .mockResolvedValueOnce(new Response('', { status: 200 }))           // event page
    await scrapeHcunits('https://hcunits.net/events/7430/')
    expect(mockFetch).toHaveBeenCalledWith('https://hcunits.net/events/7430/standings/')
    mockFetch.mockRestore()
  })

  it('does NOT modify URLs that already include /standings/', async () => {
    const mockFetch = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(VALID_HTML, { status: 200 }))
      .mockResolvedValueOnce(new Response('', { status: 200 }))
    await scrapeHcunits('https://hcunits.net/events/7430/standings/')
    expect(mockFetch).toHaveBeenCalledWith('https://hcunits.net/events/7430/standings/')
    mockFetch.mockRestore()
  })

  it('throws a descriptive error for a non-hcunits.net URL', async () => {
    await expect(scrapeHcunits('https://evil.com/tournaments/1')).rejects.toThrow(/hcunits\.net/i)
  })

  it('throws a descriptive error for a malformed URL', async () => {
    await expect(scrapeHcunits('not-a-url')).rejects.toThrow(/invalid url/i)
  })

  it('fetches and parses a valid hcunits.net URL (old format — no player pages)', async () => {
    const mockFetch = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(VALID_HTML,   { status: 200 }))  // standings
      .mockResolvedValueOnce(new Response(EVENT_HTML,   { status: 200 }))  // event page
    const result = await scrapeHcunits(SOURCE_URL)
    expect(result.name).toBe('300pts Silver Pulp Regional')  // from event page JSON-LD
    expect(result.date).toBe('2026-05-31T17:30:00-03:00')
    expect(result.format).toBe('Silver Pulp')
    expect(result.players).toHaveLength(3)
    mockFetch.mockRestore()
  })

  it('falls back to standings name/date when event page is unavailable', async () => {
    const mockFetch = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(VALID_HTML, { status: 200 }))  // standings
      .mockResolvedValueOnce(new Response('', { status: 404 }))           // event page fails
    const result = await scrapeHcunits(SOURCE_URL)
    expect(result.name).toBe('Summer Heroclix Open')  // from standings <h1>
    mockFetch.mockRestore()
  })

  it('throws when the HTTP response is not ok', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response('Not Found', { status: 404 })
    )
    await expect(scrapeHcunits(SOURCE_URL)).rejects.toThrow(/404/)
    vi.restoreAllMocks()
  })
})

describe('scrapeHcunits — player page enrichment (real hcunits.net format)', () => {
  it('fetches individual player pages and enriches players with Score and /users/ slug', async () => {
    const mockFetch = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(HCUNITS_STANDINGS_HTML, { status: 200 })) // standings
      .mockResolvedValueOnce(new Response(EVENT_HTML,              { status: 200 })) // event page
      .mockResolvedValueOnce(new Response(PLAYER_PAGE_CHAMP,       { status: 200 })) // player 11
      .mockResolvedValueOnce(new Response(PLAYER_PAGE_RUNNER,      { status: 200 })) // player 22

    const result = await scrapeHcunits(SOURCE_URL)

    // Username overridden from display name to /users/ slug
    expect(result.players[0].username).toBe('champ-slug')
    expect(result.players[1].username).toBe('runner-slug')

    // Score populated from player pages
    expect(result.players[0].points).toBe(900)
    expect(result.players[1].points).toBe(750)

    // W-L and OWP/OOWP still present from standings
    expect(result.players[0]).toMatchObject({ wins: 5, losses: 0 })
    expect(result.players[0].owp).toBeCloseTo(0.733)
    expect(result.players[0].oowp).toBeCloseTo(0.611)

    mockFetch.mockRestore()
  })

  it('does NOT use navigation links like /users/me/teams/ as username (must return real slug)', async () => {
    // Regression: the first /users/ link on the page is /users/me/teams/ whose
    // last segment is 'teams'. If the filter is wrong, ALL players get
    // username='teams' and computeStats merges them into one entry.
    const mockFetch = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(HCUNITS_STANDINGS_HTML, { status: 200 }))
      .mockResolvedValueOnce(new Response(EVENT_HTML,              { status: 200 }))
      .mockResolvedValueOnce(new Response(PLAYER_PAGE_CHAMP,       { status: 200 }))
      .mockResolvedValueOnce(new Response(PLAYER_PAGE_RUNNER,      { status: 200 }))

    const result = await scrapeHcunits(SOURCE_URL)

    // Must be the real slugs, never 'teams' or any nav-link segment
    expect(result.players[0].username).toBe('champ-slug')
    expect(result.players[1].username).toBe('runner-slug')
    expect(result.players.every(p => p.username !== 'teams')).toBe(true)

    mockFetch.mockRestore()
  })

  it('keeps display name username when player page fetch fails', async () => {
    const mockFetch = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(HCUNITS_STANDINGS_HTML, { status: 200 }))
      .mockResolvedValueOnce(new Response(EVENT_HTML,              { status: 200 }))
      .mockResolvedValueOnce(new Response('',                      { status: 500 }))
      .mockResolvedValueOnce(new Response('',                      { status: 500 }))

    const result = await scrapeHcunits(SOURCE_URL)
    expect(result.players[0].username).toBe('Champ Full Name')
    expect(result.players[0].points).toBeUndefined()

    mockFetch.mockRestore()
  })
})
