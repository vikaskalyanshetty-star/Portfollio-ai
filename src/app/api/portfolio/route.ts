import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { getMultipleQuotes, fetchStockSector } from '@/lib/market-data'
import { calcCAGR } from '@/lib/utils'
import { AssetType } from '@/types'

const SECTOR_COLORS: Record<string, string> = {
  Technology: '#6366f1', Finance: '#22d3ee', Healthcare: '#10b981',
  Energy: '#f59e0b', Consumer: '#ef4444', Industrial: '#8b5cf6',
  Materials: '#ec4899', Utilities: '#14b8a6', 'Real Estate': '#f97316',
  Equities: '#a78bfa', 'Mutual Fund': '#22d3ee', ETF: '#10b981',
  Unknown: '#94a3b8',
}

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const holdings = await prisma.holding.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'desc' },
  })

  if (holdings.length === 0) {
    return Response.json({ holdings: [], quotes: {}, summary: emptySummary() })
  }

  const symbolsForQuotes = holdings.map((h) => ({
    symbol: h.symbol,
    assetType: h.assetType as AssetType,
    exchange: h.exchange || undefined,
  }))

  const quotesMap = await getMultipleQuotes(symbolsForQuotes)
  const quotes: Record<string, unknown> = {}
  quotesMap.forEach((q, sym) => { quotes[sym] = q })

  // Compute summary
  let totalValue = 0, totalInvested = 0, dayGain = 0
  const sectorMap = new Map<string, number>()
  const assetMap = new Map<string, number>()
  const earliestDate = (holdings as Array<{ buyDate: Date | null; createdAt: Date }>).reduce((min: Date, h) => {
    const d = h.buyDate || h.createdAt
    return d < min ? d : min
  }, new Date())

  // Resolve sector labels for each holding (parallel, cached 24h)
  const holdingsList = holdings as Array<{ symbol: string; avgBuyPrice: number; quantity: number; sector: string | null; assetType: string; exchange: string | null; buyDate: Date | null; createdAt: Date }>
  const sectorLookups = await Promise.all(holdingsList.map(async (h) => {
    if (h.assetType === 'MUTUAL_FUND') return 'Mutual Fund'
    if (h.assetType === 'ETF') return 'ETF'
    if (h.sector) return h.sector
    const fetched = await fetchStockSector(h.symbol, h.exchange || undefined)
    // Yahoo Finance doesn't reliably return sectors for Indian NSE stocks — fall back to "Equities"
    return fetched === 'Unknown' ? 'Equities' : fetched
  }))

  for (let i = 0; i < holdingsList.length; i++) {
    const h = holdingsList[i]
    const q = quotesMap.get(h.symbol)
    const price = q?.price || h.avgBuyPrice
    const value = price * h.quantity
    const invested = h.avgBuyPrice * h.quantity
    totalValue += value
    totalInvested += invested
    dayGain += (q?.change || 0) * h.quantity

    const sector = sectorLookups[i] || 'Equities'
    sectorMap.set(sector, (sectorMap.get(sector) || 0) + value)
    assetMap.set(h.assetType, (assetMap.get(h.assetType) || 0) + value)
  }

  const totalPnl = totalValue - totalInvested
  const totalPnlPercent = totalInvested > 0 ? (totalPnl / totalInvested) * 100 : 0
  const dayGainPercent = totalInvested > 0 ? (dayGain / totalInvested) * 100 : 0
  const years = (Date.now() - earliestDate.getTime()) / (1000 * 60 * 60 * 24 * 365)
  const cagr = years > 0.1 ? calcCAGR(totalInvested, totalValue, years) : totalPnlPercent

  // Risk score: based on diversification
  const sectors = sectorMap.size
  const assetTypes = assetMap.size
  const riskScore = Math.min(100, sectors * 12 + assetTypes * 10 + (holdings.length > 5 ? 20 : holdings.length * 4))
  const diversificationScore = Math.min(100, sectors * 15 + assetTypes * 12 + Math.min(20, holdings.length * 3))

  const sectorAllocation = Array.from(sectorMap.entries()).map(([sector, value]) => ({
    sector,
    value,
    percent: totalValue > 0 ? (value / totalValue) * 100 : 0,
    color: SECTOR_COLORS[sector] || SECTOR_COLORS.Unknown,
  }))

  const assetAllocation = Array.from(assetMap.entries()).map(([type, value]) => ({
    type,
    value,
    percent: totalValue > 0 ? (value / totalValue) * 100 : 0,
    color: '#6366f1',
  }))

  return Response.json({
    holdings: holdings.map((h) => ({
      id: h.id,
      symbol: h.symbol,
      name: h.name,
      assetType: h.assetType,
      exchange: h.exchange,
      quantity: h.quantity,
      avgBuyPrice: h.avgBuyPrice,
      buyDate: h.buyDate?.toISOString(),
      sector: h.sector,
      notes: h.notes,
      isSIP: h.isSIP,
      sipAmount: h.sipAmount,
      sipDate: h.sipDate,
      createdAt: h.createdAt.toISOString(),
      updatedAt: h.updatedAt.toISOString(),
    })),
    quotes,
    summary: {
      totalValue,
      totalInvested,
      totalPnl,
      totalPnlPercent,
      dayGain,
      dayGainPercent,
      riskScore,
      diversificationScore,
      cagr,
      sectorAllocation,
      assetAllocation,
    },
  })
}

function emptySummary() {
  return {
    totalValue: 0,
    totalInvested: 0,
    totalPnl: 0,
    totalPnlPercent: 0,
    dayGain: 0,
    dayGainPercent: 0,
    riskScore: 0,
    diversificationScore: 0,
    cagr: 0,
    sectorAllocation: [],
    assetAllocation: [],
  }
}
