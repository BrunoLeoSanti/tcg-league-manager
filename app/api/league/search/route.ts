import { NextRequest, NextResponse } from 'next/server'
import { findLeagueIdByName } from '@/lib/kv'

export async function GET(req: NextRequest) {
  const name = req.nextUrl.searchParams.get('name')
  if (!name?.trim()) {
    return NextResponse.json({ error: 'name is required' }, { status: 400 })
  }
  const id = await findLeagueIdByName(name)
  if (!id) return NextResponse.json({ error: 'Liga no encontrada' }, { status: 404 })
  return NextResponse.json({ id })
}
