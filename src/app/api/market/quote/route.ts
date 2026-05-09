import { NextRequest } from 'next/server'
import { getQuote } from '@/lib/market-data'
import { AssetType } from '@/types'

export async function GET(req: NextRequest) {
  const symbol = req.nextUrl.searchParams.get('symbol')
  const assetType = req.nextUrl.searchParams.get('assetType') as AssetType | null
  const exchange = req.nextUrl.searchParams.get('exchange') || undefined

  if (!symbol) return Response.json({ error: 'symbol required' }, { status: 400 })

  const quote = await getQuote(symbol, assetType || undefined, exchange)
  if (!quote) return Response.json({ error: 'Quote not found' }, { status: 404 })
  return Response.json(quote)
}
