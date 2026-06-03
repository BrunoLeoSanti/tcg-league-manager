import { NextRequest, NextResponse } from 'next/server'
import { scrapeHcunits } from '@/lib/scraper'

export async function POST(req: NextRequest) {
  try {
    const { url } = await req.json()
    if (!url || typeof url !== 'string') {
      return NextResponse.json({ error: 'url is required' }, { status: 400 })
    }

    const tournament = await scrapeHcunits(url)
    return NextResponse.json({ tournament })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Scrape failed'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
