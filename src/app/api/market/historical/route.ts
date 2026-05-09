import { NextRequest } from 'next/server'
import { getHistoricalData } from '@/lib/market-data'
import { AssetType } from '@/types'

export async function GET(req: NextRequest) {
  const symbol = req.nextUrl.searchParams.get('symbol')
  const range = (req.nextUrl.searchParams.get('range') || '1y') as '1mo' | '3mo' | '6mo' | '1y' | '2y' | '5y'
  const assetType = req.nextUrl.searchParams.get('assetType') as AssetType | null
  const exchange = req.nextUrl.searchParams.get('exchange') || undefined

  if (!symbol) return Response.json({ error: 'symbol required' }, { status: 400 })

  const candles = await getHistoricalData(symbol, range, assetType || undefined, exchange)
  return Response.json({ candles })
}
