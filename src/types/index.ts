export type AssetType = 'STOCK' | 'MUTUAL_FUND' | 'ETF' | 'INDEX_FUND'
export type TransactionType = 'BUY' | 'SELL' | 'DIVIDEND' | 'SIP'
export type AlertType = 'PRICE' | 'RSI' | 'STOP_LOSS' | 'TARGET_PRICE' | 'SIP_REMINDER' | 'EARNINGS'
export type RecommendationAction = 'HOLD' | 'BUY' | 'SELL' | 'PARTIAL_PROFIT' | 'HIGH_RISK'

export interface Holding {
  id: string
  symbol: string
  name: string
  assetType: AssetType
  exchange?: string
  quantity: number
  avgBuyPrice: number
  buyDate?: string
  sector?: string
  notes?: string
  isSIP: boolean
  sipAmount?: number
  sipDate?: number
  createdAt: string
  updatedAt: string
  // Computed live fields
  currentPrice?: number
  currentValue?: number
  investedValue?: number
  pnl?: number
  pnlPercent?: number
  dayChange?: number
  dayChangePercent?: number
}

export interface Quote {
  symbol: string
  name: string
  price: number
  change: number
  changePercent: number
  open: number
  high: number
  low: number
  previousClose: number
  volume: number
  marketCap?: number
  pe?: number
  eps?: number
  week52High?: number
  week52Low?: number
  exchange?: string
  currency?: string
  timestamp?: number
}

export interface FundamentalData {
  symbol: string
  name: string
  pe?: number
  pb?: number
  roe?: number
  roce?: number
  debtToEquity?: number
  revenueGrowth?: number
  profitGrowth?: number
  eps?: number
  bookValue?: number
  dividendYield?: number
  marketCap?: number
  sector?: string
  industry?: string
  description?: string
  promoterHolding?: number
  fiiHolding?: number
  diiHolding?: number
  intrinsicValue?: number
  fairValueHigh?: number
  fairValueLow?: number
  valuationStatus?: 'UNDERVALUED' | 'FAIRLY_VALUED' | 'OVERVALUED'
  // Mutual fund specific
  expenseRatio?: number
  sharpeRatio?: number
  sortinoRatio?: number
  aum?: number
  riskCategory?: string
  fundManager?: string
  benchmarkReturn?: number
}

export interface TechnicalData {
  symbol: string
  rsi?: number
  macd?: number
  macdSignal?: number
  macdHistogram?: number
  sma20?: number
  sma50?: number
  sma200?: number
  ema20?: number
  bollingerUpper?: number
  bollingerMiddle?: number
  bollingerLower?: number
  volume?: number
  avgVolume?: number
  momentum?: number
  trend?: 'STRONG_UP' | 'UP' | 'NEUTRAL' | 'DOWN' | 'STRONG_DOWN'
  sentiment?: 'BULLISH' | 'NEUTRAL' | 'BEARISH'
  support?: number
  resistance?: number
  breakout?: boolean
}

export interface AiRecommendation {
  id: string
  symbol: string
  name: string
  action: RecommendationAction
  summary: string
  strengths: string[]
  risks: string[]
  technicalOutlook: string
  fundamentalOutlook: string
  shortTermOutlook: string
  longTermOutlook: string
  confidenceScore: number
  generatedAt: string
  expiresAt: string
}

export interface PortfolioSummary {
  totalValue: number
  totalInvested: number
  totalPnl: number
  totalPnlPercent: number
  dayGain: number
  dayGainPercent: number
  riskScore: number
  diversificationScore: number
  cagr: number
  holdings: Holding[]
  sectorAllocation: SectorAllocation[]
  assetAllocation: AssetAllocation[]
}

export interface SectorAllocation {
  sector: string
  value: number
  percent: number
  color: string
}

export interface AssetAllocation {
  type: AssetType
  value: number
  percent: number
  color: string
}

export interface Alert {
  id: string
  symbol: string
  name: string
  alertType: AlertType
  condition: string
  targetValue: number
  message?: string
  isActive: boolean
  triggered: boolean
  triggeredAt?: string
  createdAt: string
}

export interface Goal {
  id: string
  name: string
  targetAmount: number
  currentAmount: number
  targetDate: string
  monthlyTarget?: number
  category?: string
  progress?: number
}

export interface CandleData {
  time: number
  open: number
  high: number
  low: number
  close: number
  volume?: number
}

export interface SearchResult {
  symbol: string
  name: string
  exchange: string
  assetType: AssetType
  sector?: string
}
