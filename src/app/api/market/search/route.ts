import { NextRequest } from 'next/server'
import { searchAssets } from '@/lib/market-data'

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get('q') || ''
  if (!q || q.length < 2) return Response.json({ results: [] })

  const results = await searchAssets(q)
  return Response.json({ results })
}
