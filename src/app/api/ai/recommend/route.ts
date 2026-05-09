import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { NextRequest } from 'next/server'
import { getHistoricalData, getQuote } from '@/lib/market-data'
import { getFundamentalAnalysis } from '@/lib/fundamental-analysis'
import { analyzeTechnicals } from '@/lib/technical-analysis'
import { generateAiRecommendation } from '@/lib/ai-advisor'
import { AssetType } from '@/types'

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { symbol, name, assetType, exchange, avgBuyPrice } = body

  if (!symbol || !name || !assetType) {
    return Response.json({ error: 'Missing fields' }, { status: 400 })
  }

  // Check cache — valid for 6 hours
  const cached = await prisma.aiRecommendation.findFirst({
    where: {
      userId: session.user.id,
      symbol,
      expiresAt: { gt: new Date() },
    },
    orderBy: { generatedAt: 'desc' },
  })
  if (cached) return Response.json({ recommendation: cached })

  // Fetch data
  const [candles, fundamental, quote] = await Promise.all([
    getHistoricalData(symbol, '1y', assetType as AssetType, exchange),
    assetType !== 'MUTUAL_FUND' ? getFundamentalAnalysis(symbol, exchange) : Promise.resolve(null),
    getQuote(symbol, assetType as AssetType, exchange),
  ])

  const technical = candles.length >= 26 ? analyzeTechnicals(candles) : null
  const currentPrice = quote?.price || avgBuyPrice || 0

  const rec = await generateAiRecommendation(symbol, name, fundamental, technical, currentPrice, avgBuyPrice || currentPrice)

  // Save to DB
  const saved = await prisma.aiRecommendation.create({
    data: {
      userId: session.user.id,
      ...rec,
      strengths: rec.strengths,
      risks: rec.risks,
      generatedAt: new Date(),
      expiresAt: new Date(Date.now() + 6 * 60 * 60 * 1000),
    },
  })

  return Response.json({ recommendation: saved })
}

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const symbol = req.nextUrl.searchParams.get('symbol')
  const where = symbol
    ? { userId: session.user.id, symbol, expiresAt: { gt: new Date() } }
    : { userId: session.user.id }

  const recs = await prisma.aiRecommendation.findMany({
    where,
    orderBy: { generatedAt: 'desc' },
    take: symbol ? 1 : 50,
  })

  return Response.json({ recommendations: recs })
}
