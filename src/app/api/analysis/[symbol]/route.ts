import { NextRequest } from 'next/server'
import { getHistoricalData } from '@/lib/market-data'
import { getFundamentalAnalysis } from '@/lib/fundamental-analysis'
import { analyzeTechnicals } from '@/lib/technical-analysis'
import { AssetType } from '@/types'

export async function GET(req: NextRequest, { params }: { params: Promise<{ symbol: string }> }) {
  const { symbol } = await params
  const assetType = req.nextUrl.searchParams.get('assetType') as AssetType | null
  const exchange = req.nextUrl.searchParams.get('exchange') || undefined

  const [candles, fundamental] = await Promise.all([
    getHistoricalData(symbol, '1y', assetType || undefined, exchange),
    assetType !== 'MUTUAL_FUND' ? getFundamentalAnalysis(symbol, exchange) : Promise.resolve(null),
  ])

  const technical = candles.length >= 26 ? analyzeTechnicals(candles) : null
  if (technical) technical.symbol = symbol

  return Response.json({ fundamental, technical, candleCount: candles.length })
}
