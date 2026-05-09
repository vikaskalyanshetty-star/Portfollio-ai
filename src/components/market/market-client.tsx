'use client'

import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { TrendingUp, TrendingDown, RefreshCw } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatCurrency, formatPercent, cn } from '@/lib/utils'
import { Quote } from '@/types'

const INDICES = [
  { symbol: '^NSEI', name: 'Nifty 50', exchange: 'NSE' },
  { symbol: '^BSESN', name: 'Sensex', exchange: 'BSE' },
  { symbol: '^NSMIDCP', name: 'Nifty Midcap 100', exchange: 'NSE' },
  { symbol: 'NIFTYSMLCAP100.NS', name: 'Nifty Smallcap 100', exchange: 'NSE' },
  { symbol: '^CNX500', name: 'Nifty 500', exchange: 'NSE' },
  { symbol: '^INDIAVIX', name: 'India VIX', exchange: 'NSE' },
]

const POPULAR_STOCKS = [
  { symbol: 'RELIANCE.NS', name: 'Reliance' },
  { symbol: 'TCS.NS', name: 'TCS' },
  { symbol: 'HDFCBANK.NS', name: 'HDFC Bank' },
  { symbol: 'INFY.NS', name: 'Infosys' },
  { symbol: 'WIPRO.NS', name: 'Wipro' },
  { symbol: 'BAJFINANCE.NS', name: 'Bajaj Finance' },
  { symbol: 'ICICIBANK.NS', name: 'ICICI Bank' },
  { symbol: 'TITAN.NS', name: 'Titan' },
]

function QuoteCard({ symbol, name, compact = false }: { symbol: string; name: string; compact?: boolean }) {
  const { data: quote, isLoading } = useQuery<Quote>({
    queryKey: ['quote', symbol],
    queryFn: async () => {
      const res = await fetch(`/api/market/quote?symbol=${symbol}`)
      if (!res.ok) throw new Error()
      return res.json()
    },
    refetchInterval: 60_000,
    staleTime: 30_000,
  })

  if (isLoading) return <div className={`skeleton rounded-xl ${compact ? 'h-16' : 'h-24'}`} />

  const positive = (quote?.changePercent || 0) >= 0

  if (compact) {
    return (
      <div className="flex items-center justify-between p-3 rounded-xl bg-slate-800/50 hover:bg-slate-800 transition-colors">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/10 flex items-center justify-center text-xs font-bold text-indigo-400">
            {name.slice(0, 2)}
          </div>
          <div>
            <p className="text-sm font-medium text-slate-100">{name}</p>
            <p className="text-xs text-slate-500">{symbol}</p>
          </div>
        </div>
        {quote && (
          <div className="text-right">
            <p className="text-sm font-mono text-slate-100">{formatCurrency(quote.price)}</p>
            <div className={cn('flex items-center justify-end gap-1', positive ? 'text-emerald-400' : 'text-red-400')}>
              {positive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
              <span className="text-xs">{formatPercent(quote.changePercent)}</span>
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className={`p-4 rounded-xl border transition-colors ${positive ? 'border-emerald-500/20 bg-emerald-500/5' : 'border-red-500/20 bg-red-500/5'}`}>
      <div className="flex items-center justify-between mb-2">
        <p className="text-sm font-semibold text-slate-100">{name}</p>
        <div className={cn('flex items-center gap-1', positive ? 'text-emerald-400' : 'text-red-400')}>
          {positive ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
          <span className="text-sm font-medium">{quote ? formatPercent(quote.changePercent) : '—'}</span>
        </div>
      </div>
      <p className="text-2xl font-bold font-mono text-slate-100">{quote ? (quote.price ?? 0).toLocaleString('en-IN') : '—'}</p>
      {quote && quote.change != null && (
        <p className={cn('text-xs mt-1', positive ? 'text-emerald-400/70' : 'text-red-400/70')}>
          {positive ? '+' : ''}{quote.change.toFixed(2)} pts today
        </p>
      )}
    </div>
  )
}

export function MarketClient() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Market Overview</h1>
          <p className="text-sm text-slate-500 mt-1">Live indices and popular stocks</p>
        </div>
        <Badge variant="success" className="gap-1.5">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          Live
        </Badge>
      </div>

      {/* Indices */}
      <Card>
        <CardHeader><CardTitle>Indian Indices</CardTitle></CardHeader>
        <CardContent>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {INDICES.map(({ symbol, name }) => (
              <QuoteCard key={symbol} symbol={symbol} name={name} />
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Popular stocks */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Popular Stocks</CardTitle>
            <p className="text-xs text-slate-500">Click to analyze</p>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid sm:grid-cols-2 gap-2">
            {POPULAR_STOCKS.map(({ symbol, name }) => (
              <Link key={symbol} href={`/asset/${encodeURIComponent(symbol)}?type=STOCK&exchange=NSE`}>
                <QuoteCard symbol={symbol} name={name} compact />
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
