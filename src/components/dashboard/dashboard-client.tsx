'use client'

import { useEffect, useCallback, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { usePortfolioStore } from '@/store/portfolio'
import { SummaryCards } from './summary-cards'
import { AllocationCharts } from './allocation-charts'
import { HoldingsTable } from './holdings-table'
import { PerformanceChart } from './performance-chart'
import { PortfolioHealthWidget } from './portfolio-health-widget'
import { QuickActions } from './quick-actions'
import { cn } from '@/lib/utils'
import { Holding, Quote } from '@/types'

interface PortfolioResponse {
  holdings: Holding[]
  quotes: Record<string, Quote>
  summary: {
    totalValue: number
    totalInvested: number
    totalPnl: number
    totalPnlPercent: number
    dayGain: number
    dayGainPercent: number
    riskScore: number
    diversificationScore: number
    cagr: number
    sectorAllocation: Array<{ sector: string; value: number; percent: number; color: string }>
    assetAllocation: Array<{ type: string; value: number; percent: number; color: string }>
  }
}

export function DashboardClient() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [filter, setFilter] = useState<string>('ALL')
  const { setHoldings, updateQuotes, setPortfolioSummary, setLoading, setLastUpdated } = usePortfolioStore()

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/signin')
  }, [status, router])

  const fetchPortfolio = useCallback(async (): Promise<PortfolioResponse> => {
    const res = await fetch('/api/portfolio')
    if (!res.ok) throw new Error('Failed to fetch portfolio')
    return res.json()
  }, [])

  const { data, isLoading, error } = useQuery({
    queryKey: ['portfolio', session?.user?.id],
    queryFn: fetchPortfolio,
    enabled: !!session?.user,
    refetchInterval: 60_000,
  })

  useEffect(() => {
    setLoading(isLoading)
  }, [isLoading, setLoading])

  useEffect(() => {
    if (data) {
      setHoldings(data.holdings)
      const qMap = new Map(Object.entries(data.quotes))
      updateQuotes(qMap)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      setPortfolioSummary({ ...data.summary, holdings: data.holdings } as any)
      setLastUpdated(new Date())
    }
  }, [data, setHoldings, updateQuotes, setPortfolioSummary, setLastUpdated])

  if (status === 'loading' || isLoading) {
    return <DashboardSkeleton />
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64 text-slate-400">
        <div className="text-center">
          <p className="text-lg font-medium text-slate-300 mb-2">Failed to load portfolio</p>
          <p className="text-sm">{(error as Error).message}</p>
        </div>
      </div>
    )
  }

  const apiSummary = data?.summary
  const holdings = data?.holdings || []
  const quotes = data?.quotes || {}
  const hasHoldings = holdings.length > 0

  // Compute filtered summary from holdings + live quotes
  const filteredHoldings = filter === 'ALL' ? holdings : holdings.filter((h) => h.assetType === filter)
  const filteredEnriched = filteredHoldings.map((h) => {
    const q = quotes[h.symbol]
    const currentPrice = q?.price || h.avgBuyPrice
    const currentValue = currentPrice * h.quantity
    const dayGainPerUnit = q?.change || 0
    return { ...h, currentValue, dayGain: dayGainPerUnit * h.quantity }
  })
  const filteredValue = filteredEnriched.reduce((s, h) => s + h.currentValue, 0)
  const filteredInvested = filteredEnriched.reduce((s, h) => s + h.avgBuyPrice * h.quantity, 0)
  const filteredPnl = filteredValue - filteredInvested
  const filteredPnlPct = filteredInvested > 0 ? (filteredPnl / filteredInvested) * 100 : 0
  const filteredDayGain = filteredEnriched.reduce((s, h) => s + h.dayGain, 0)
  const filteredDayGainPct = filteredValue > 0 ? (filteredDayGain / (filteredValue - filteredDayGain)) * 100 : 0

  const filteredSummary = apiSummary ? {
    ...apiSummary,
    totalValue: filteredValue,
    totalInvested: filteredInvested,
    totalPnl: filteredPnl,
    totalPnlPercent: filteredPnlPct,
    dayGain: filteredDayGain,
    dayGainPercent: filteredDayGainPct,
  } : undefined

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">
            Good {getGreeting()}, {session?.user?.name?.split(' ')[0] || 'Investor'} 👋
          </h1>
          <p className="text-sm text-slate-500 mt-1">Here&apos;s your portfolio overview</p>
        </div>
        <QuickActions />
      </div>

      {!hasHoldings ? (
        <EmptyPortfolio />
      ) : (
        <>
          {/* Filter tabs */}
          <div className="flex gap-1.5 bg-slate-800 rounded-lg p-1 w-fit">
            {['ALL', 'STOCK', 'MUTUAL_FUND', 'ETF'].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={cn('px-3 py-1.5 text-xs rounded-md transition-colors font-medium', filter === f ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-100')}
              >
                {f === 'ALL' ? 'All' : f === 'MUTUAL_FUND' ? 'Mutual Funds' : f}
              </button>
            ))}
          </div>

          <SummaryCards summary={filteredSummary} />
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <PerformanceChart />
            </div>
            <div>
              <PortfolioHealthWidget summary={apiSummary} />
            </div>
          </div>
          <div className="grid lg:grid-cols-2 gap-6">
            <AllocationCharts summary={apiSummary} />
          </div>
          <HoldingsTable holdings={filteredHoldings} quotes={quotes} />
        </>
      )}
    </div>
  )
}

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'morning'
  if (h < 17) return 'afternoon'
  return 'evening'
}

function EmptyPortfolio() {
  return (
    <div className="flex flex-col items-center justify-center py-20 rounded-2xl bg-slate-900 border border-slate-800 border-dashed">
      <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 flex items-center justify-center mb-4">
        <svg className="w-8 h-8 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v16m8-8H4" />
        </svg>
      </div>
      <h3 className="text-lg font-semibold text-slate-100 mb-2">Add your first holding</h3>
      <p className="text-sm text-slate-500 text-center max-w-sm mb-6">
        Start by adding stocks or mutual funds to your portfolio. We&apos;ll fetch live prices and generate AI analysis automatically.
      </p>
      <a href="/portfolio" className="px-6 py-2.5 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors">
        Add Holdings
      </a>
    </div>
  )
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="h-8 w-64 skeleton" />
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-28 rounded-xl skeleton" />
        ))}
      </div>
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 h-64 rounded-xl skeleton" />
        <div className="h-64 rounded-xl skeleton" />
      </div>
      <div className="h-80 rounded-xl skeleton" />
    </div>
  )
}
