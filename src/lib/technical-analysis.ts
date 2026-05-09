import { CandleData, TechnicalData } from '@/types'

function sma(prices: number[], period: number): number[] {
  const result: number[] = []
  for (let i = 0; i < prices.length; i++) {
    if (i < period - 1) { result.push(NaN); continue }
    const slice = prices.slice(i - period + 1, i + 1)
    result.push(slice.reduce((a, b) => a + b, 0) / period)
  }
  return result
}

function ema(prices: number[], period: number): number[] {
  const k = 2 / (period + 1)
  const result: number[] = []
  for (let i = 0; i < prices.length; i++) {
    if (i === 0) { result.push(prices[0]); continue }
    result.push(prices[i] * k + result[i - 1] * (1 - k))
  }
  return result
}

function rsi(prices: number[], period = 14): number[] {
  const result: number[] = new Array(period).fill(NaN)
  let avgGain = 0, avgLoss = 0
  for (let i = 1; i <= period; i++) {
    const diff = prices[i] - prices[i - 1]
    if (diff > 0) avgGain += diff
    else avgLoss -= diff
  }
  avgGain /= period
  avgLoss /= period
  result.push(avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss))
  for (let i = period + 1; i < prices.length; i++) {
    const diff = prices[i] - prices[i - 1]
    const gain = diff > 0 ? diff : 0
    const loss = diff < 0 ? -diff : 0
    avgGain = (avgGain * (period - 1) + gain) / period
    avgLoss = (avgLoss * (period - 1) + loss) / period
    result.push(avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss))
  }
  return result
}

function macd(prices: number[], fast = 12, slow = 26, signal = 9): { macd: number[]; signal: number[]; histogram: number[] } {
  const fastEma = ema(prices, fast)
  const slowEma = ema(prices, slow)
  const macdLine = fastEma.map((v, i) => v - slowEma[i])
  const signalLine = ema(macdLine, signal)
  const histogram = macdLine.map((v, i) => v - signalLine[i])
  return { macd: macdLine, signal: signalLine, histogram }
}

function bollingerBands(prices: number[], period = 20, stdDev = 2): { upper: number[]; middle: number[]; lower: number[] } {
  const middle = sma(prices, period)
  const upper: number[] = []
  const lower: number[] = []
  for (let i = 0; i < prices.length; i++) {
    if (i < period - 1) { upper.push(NaN); lower.push(NaN); continue }
    const slice = prices.slice(i - period + 1, i + 1)
    const mean = middle[i]
    const variance = slice.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / period
    const sd = Math.sqrt(variance)
    upper.push(mean + stdDev * sd)
    lower.push(mean - stdDev * sd)
  }
  return { upper, middle, lower }
}

function detectSupport(candles: CandleData[], lookback = 20): number {
  const lows = candles.slice(-lookback).map((c) => c.low)
  return Math.min(...lows)
}

function detectResistance(candles: CandleData[], lookback = 20): number {
  const highs = candles.slice(-lookback).map((c) => c.high)
  return Math.max(...highs)
}

function detectBreakout(candles: CandleData[], resistance: number): boolean {
  const recent = candles.slice(-3)
  return recent.some((c) => c.close > resistance * 1.02)
}

function calcTrend(prices: number[]): TechnicalData['trend'] {
  const last = prices[prices.length - 1]
  const sma20val = sma(prices, 20).slice(-1)[0]
  const sma50val = sma(prices, 50).slice(-1)[0]
  const sma200val = sma(prices, 200).slice(-1)[0]
  if (!sma200val) return 'NEUTRAL'
  if (last > sma20val && last > sma50val && last > sma200val && sma20val > sma50val) return 'STRONG_UP'
  if (last > sma50val && last > sma200val) return 'UP'
  if (last < sma20val && last < sma50val && last < sma200val && sma20val < sma50val) return 'STRONG_DOWN'
  if (last < sma50val && last < sma200val) return 'DOWN'
  return 'NEUTRAL'
}

function calcSentiment(rsiVal: number, macdVal: number, trend: string): TechnicalData['sentiment'] {
  let score = 0
  if (rsiVal > 60) score++
  else if (rsiVal < 40) score--
  if (macdVal > 0) score++
  else if (macdVal < 0) score--
  if (trend === 'STRONG_UP' || trend === 'UP') score++
  else if (trend === 'STRONG_DOWN' || trend === 'DOWN') score--
  if (score >= 2) return 'BULLISH'
  if (score <= -2) return 'BEARISH'
  return 'NEUTRAL'
}

function calcMomentum(prices: number[], period = 10): number {
  if (prices.length < period) return 0
  const current = prices[prices.length - 1]
  const prev = prices[prices.length - period]
  return prev > 0 ? ((current - prev) / prev) * 100 : 0
}

export function analyzeTechnicals(candles: CandleData[]): TechnicalData | null {
  if (!candles || candles.length < 26) return null
  const closes = candles.map((c) => c.close)
  const volumes = candles.map((c) => c.volume || 0)

  const rsiArr = rsi(closes)
  const macdData = macd(closes)
  const bb = bollingerBands(closes)
  const sma20arr = sma(closes, 20)
  const sma50arr = sma(closes, 50)
  const sma200arr = sma(closes, 200)
  const ema20arr = ema(closes, 20)

  const lastIdx = closes.length - 1
  const rsiVal = rsiArr[lastIdx]
  const macdVal = macdData.macd[lastIdx]
  const macdSignalVal = macdData.signal[lastIdx]
  const support = detectSupport(candles)
  const resistance = detectResistance(candles)
  const trend = calcTrend(closes)
  const sentiment = calcSentiment(rsiVal, macdVal, trend ?? 'NEUTRAL')
  const momentum = calcMomentum(closes)
  const avgVol = (volumes as number[]).slice(-20).reduce((a: number, b: number) => a + b, 0) / 20

  return {
    symbol: '',
    rsi: isNaN(rsiVal) ? undefined : rsiVal,
    macd: isNaN(macdVal) ? undefined : macdVal,
    macdSignal: isNaN(macdSignalVal) ? undefined : macdSignalVal,
    macdHistogram: macdData.histogram[lastIdx],
    sma20: isNaN(sma20arr[lastIdx]) ? undefined : sma20arr[lastIdx],
    sma50: isNaN(sma50arr[lastIdx]) ? undefined : sma50arr[lastIdx],
    sma200: isNaN(sma200arr[lastIdx]) ? undefined : sma200arr[lastIdx],
    ema20: ema20arr[lastIdx],
    bollingerUpper: isNaN(bb.upper[lastIdx]) ? undefined : bb.upper[lastIdx],
    bollingerMiddle: isNaN(bb.middle[lastIdx]) ? undefined : bb.middle[lastIdx],
    bollingerLower: isNaN(bb.lower[lastIdx]) ? undefined : bb.lower[lastIdx],
    volume: volumes[lastIdx],
    avgVolume: avgVol,
    momentum,
    trend,
    sentiment,
    support,
    resistance,
    breakout: detectBreakout(candles, resistance),
  }
}

export function getSMAData(candles: CandleData[]): { sma20: number[]; sma50: number[]; sma200: number[] } {
  const closes = candles.map((c) => c.close)
  return {
    sma20: sma(closes, 20),
    sma50: sma(closes, 50),
    sma200: sma(closes, 200),
  }
}

export function getRSIData(candles: CandleData[]): number[] {
  return rsi(candles.map((c) => c.close))
}

export function getMACDData(candles: CandleData[]): { macd: number[]; signal: number[]; histogram: number[] } {
  return macd(candles.map((c) => c.close))
}

export function getBollingerData(candles: CandleData[]): { upper: number[]; middle: number[]; lower: number[] } {
  return bollingerBands(candles.map((c) => c.close))
}
