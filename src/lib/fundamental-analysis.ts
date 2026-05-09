import { FundamentalData } from '@/types'
import { getFundamentals } from './market-data'

function safeGet(obj: Record<string, unknown>, path: string): number | undefined {
  const parts = path.split('.')
  let cur: unknown = obj
  for (const p of parts) {
    if (cur == null || typeof cur !== 'object') return undefined
    cur = (cur as Record<string, unknown>)[p]
  }
  if (cur == null) return undefined
  const v = (cur as { raw?: number; fmt?: string })
  if (typeof v === 'number') return v
  if (typeof v === 'object' && v.raw != null) return v.raw
  return undefined
}

function safeStr(obj: Record<string, unknown>, path: string): string | undefined {
  const parts = path.split('.')
  let cur: unknown = obj
  for (const p of parts) {
    if (cur == null || typeof cur !== 'object') return undefined
    cur = (cur as Record<string, unknown>)[p]
  }
  if (typeof cur === 'string') return cur
  const v = cur as { longFmt?: string; fmt?: string }
  if (typeof v === 'object' && v != null) return v.longFmt || v.fmt
  return undefined
}

export async function getFundamentalAnalysis(symbol: string, exchange?: string): Promise<FundamentalData | null> {
  try {
    const raw = await getFundamentals(symbol, exchange)
    if (!raw || Object.keys(raw).length === 0) return null

    const sd = (raw.summaryDetail as Record<string, unknown>) || {}
    const ks = (raw.defaultKeyStatistics as Record<string, unknown>) || {}
    const fd = (raw.financialData as Record<string, unknown>) || {}

    const price = safeGet(sd, 'regularMarketPrice') || safeGet(fd, 'currentPrice')
    const bookValue = safeGet(ks, 'bookValue')
    const pe = safeGet(sd, 'trailingPE') || safeGet(ks, 'forwardPE')
    const eps = safeGet(ks, 'trailingEps')
    const roe = safeGet(fd, 'returnOnEquity')
    const debtToEquity = safeGet(fd, 'debtToEquity')
    const marketCap = safeGet(sd, 'marketCap')
    const revenueGrowth = safeGet(fd, 'revenueGrowth')
    const profitGrowth = safeGet(fd, 'earningsGrowth')

    // Graham Number for intrinsic value: sqrt(22.5 * EPS * BV)
    let intrinsicValue: number | undefined
    if (eps && eps > 0 && bookValue && bookValue > 0) {
      intrinsicValue = Math.sqrt(22.5 * eps * bookValue)
    }

    const pb = price && bookValue ? price / bookValue : undefined

    let valuationStatus: FundamentalData['valuationStatus'] = 'FAIRLY_VALUED'
    if (intrinsicValue && price) {
      if (price < intrinsicValue * 0.85) valuationStatus = 'UNDERVALUED'
      else if (price > intrinsicValue * 1.15) valuationStatus = 'OVERVALUED'
    }

    return {
      symbol,
      name: safeStr(raw as Record<string, unknown>, 'price.longName') || symbol,
      pe,
      pb,
      roe: roe ? roe * 100 : undefined,
      roce: undefined, // Would need balance sheet + EBIT
      debtToEquity,
      revenueGrowth: revenueGrowth ? revenueGrowth * 100 : undefined,
      profitGrowth: profitGrowth ? profitGrowth * 100 : undefined,
      eps,
      bookValue,
      dividendYield: safeGet(sd, 'dividendYield') ? (safeGet(sd, 'dividendYield') as number) * 100 : undefined,
      marketCap,
      intrinsicValue,
      fairValueHigh: intrinsicValue ? intrinsicValue * 1.15 : undefined,
      fairValueLow: intrinsicValue ? intrinsicValue * 0.85 : undefined,
      valuationStatus,
    }
  } catch {
    return null
  }
}

export function scoreFundamentals(data: FundamentalData): number {
  let score = 50 // base
  if (data.pe) {
    if (data.pe < 15) score += 15
    else if (data.pe < 25) score += 8
    else if (data.pe > 50) score -= 15
    else if (data.pe > 35) score -= 8
  }
  if (data.roe) {
    if (data.roe > 20) score += 15
    else if (data.roe > 15) score += 8
    else if (data.roe < 10) score -= 10
  }
  if (data.debtToEquity !== undefined) {
    if (data.debtToEquity < 0.5) score += 10
    else if (data.debtToEquity > 2) score -= 15
    else if (data.debtToEquity > 1) score -= 5
  }
  if (data.revenueGrowth) {
    if (data.revenueGrowth > 20) score += 10
    else if (data.revenueGrowth > 10) score += 5
    else if (data.revenueGrowth < 0) score -= 10
  }
  if (data.profitGrowth) {
    if (data.profitGrowth > 20) score += 10
    else if (data.profitGrowth < 0) score -= 10
  }
  if (data.valuationStatus === 'UNDERVALUED') score += 10
  else if (data.valuationStatus === 'OVERVALUED') score -= 10
  return Math.max(0, Math.min(100, score))
}
