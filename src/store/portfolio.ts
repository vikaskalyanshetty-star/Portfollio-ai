import { create } from 'zustand'
import { Holding, Quote, PortfolioSummary, AiRecommendation } from '@/types'

interface PortfolioState {
  holdings: Holding[]
  quotes: Map<string, Quote>
  recommendations: Map<string, AiRecommendation>
  portfolioSummary: PortfolioSummary | null
  isLoading: boolean
  lastUpdated: Date | null
  // Actions
  setHoldings: (holdings: Holding[]) => void
  updateQuotes: (quotes: Map<string, Quote>) => void
  setRecommendation: (symbol: string, rec: AiRecommendation) => void
  setPortfolioSummary: (summary: PortfolioSummary) => void
  setLoading: (v: boolean) => void
  setLastUpdated: (d: Date) => void
  addHolding: (h: Holding) => void
  removeHolding: (id: string) => void
  updateHolding: (id: string, h: Partial<Holding>) => void
  getEnrichedHoldings: () => Holding[]
}

export const usePortfolioStore = create<PortfolioState>((set, get) => ({
  holdings: [],
  quotes: new Map(),
  recommendations: new Map(),
  portfolioSummary: null,
  isLoading: false,
  lastUpdated: null,

  setHoldings: (holdings) => set({ holdings }),
  updateQuotes: (quotes) => set({ quotes }),
  setRecommendation: (symbol, rec) =>
    set((s) => {
      const m = new Map(s.recommendations)
      m.set(symbol, rec)
      return { recommendations: m }
    }),
  setPortfolioSummary: (summary) => set({ portfolioSummary: summary }),
  setLoading: (isLoading) => set({ isLoading }),
  setLastUpdated: (lastUpdated) => set({ lastUpdated }),
  addHolding: (h) => set((s) => ({ holdings: [...s.holdings, h] })),
  removeHolding: (id) => set((s) => ({ holdings: s.holdings.filter((h) => h.id !== id) })),
  updateHolding: (id, partial) =>
    set((s) => ({
      holdings: s.holdings.map((h) => (h.id === id ? { ...h, ...partial } : h)),
    })),

  getEnrichedHoldings: () => {
    const { holdings, quotes } = get()
    return holdings.map((h) => {
      const quote = quotes.get(h.symbol)
      if (!quote) return h
      const currentPrice = quote.price
      const currentValue = currentPrice * h.quantity
      const investedValue = h.avgBuyPrice * h.quantity
      const pnl = currentValue - investedValue
      const pnlPercent = investedValue > 0 ? (pnl / investedValue) * 100 : 0
      return {
        ...h,
        currentPrice,
        currentValue,
        investedValue,
        pnl,
        pnlPercent,
        dayChange: quote.change * h.quantity,
        dayChangePercent: quote.changePercent,
      }
    })
  },
}))
