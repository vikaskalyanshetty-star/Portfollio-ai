'use client'

import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import { Plus, Upload, Trash2, ArrowUpRight, TrendingUp, TrendingDown, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { AddHoldingModal } from './add-holding-modal'
import { CSVImportModal } from './csv-import-modal'
import { toast } from '@/components/ui/toaster'
import { formatCurrency, formatPercent, cn } from '@/lib/utils'
import { Holding, Quote } from '@/types'

interface PortfolioResponse {
  holdings: Holding[]
  quotes: Record<string, Quote>
  summary: {
    totalValue: number
    totalInvested: number
    totalPnl: number
    totalPnlPercent: number
  }
}

export function PortfolioClient() {
  const [addOpen, setAddOpen] = useState(false)
  const [csvOpen, setCsvOpen] = useState(false)
  const [prefill, setPrefill] = useState<{ symbol: string; name: string; assetType: string; exchange: string } | undefined>()
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<string>('ALL')
  const qc = useQueryClient()

  const { data, isLoading } = useQuery<PortfolioResponse>({
    queryKey: ['portfolio'],
    queryFn: async () => {
      const res = await fetch('/api/portfolio')
      if (!res.ok) throw new Error('Failed to load')
      return res.json()
    },
    refetchInterval: 60_000,
  })

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Remove ${name} from portfolio?`)) return
    const res = await fetch(`/api/holdings/${id}`, { method: 'DELETE' })
    if (res.ok) {
      toast({ title: 'Removed', description: `${name} removed from portfolio`, variant: 'success' })
      qc.invalidateQueries({ queryKey: ['portfolio'] })
    }
  }

  const holdings = data?.holdings || []
  const quotes = data?.quotes || {}

  const enriched = holdings.map((h) => {
    const q = quotes[h.symbol]
    const currentPrice = q?.price || h.avgBuyPrice
    const currentValue = currentPrice * h.quantity
    const investedValue = h.avgBuyPrice * h.quantity
    const pnl = currentValue - investedValue
    const pnlPercent = investedValue > 0 ? (pnl / investedValue) * 100 : 0
    return { ...h, currentPrice, currentValue, pnl, pnlPercent, dayChangePercent: q?.changePercent || 0 }
  })

  const filtered = enriched
    .filter((h) => filter === 'ALL' || h.assetType === filter)
    .filter((h) => !search || h.name.toLowerCase().includes(search.toLowerCase()) || h.symbol.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => b.currentValue - a.currentValue)

  // Summary computed from filtered holdings (updates dynamically with filter)
  const filteredValue = filtered.reduce((s, h) => s + h.currentValue, 0)
  const filteredInvested = filtered.reduce((s, h) => s + h.avgBuyPrice * h.quantity, 0)
  const filteredPnl = filteredValue - filteredInvested
  const filteredPnlPct = filteredInvested > 0 ? (filteredPnl / filteredInvested) * 100 : 0

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Portfolio</h1>
          <p className="text-sm text-slate-500 mt-1">{holdings.length} holdings</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="gap-2 hidden sm:flex" onClick={() => setCsvOpen(true)}>
            <Upload className="w-4 h-4" />CSV Import
          </Button>
          <Button size="sm" className="gap-2" onClick={() => setAddOpen(true)}>
            <Plus className="w-4 h-4" />Add Holding
          </Button>
        </div>
      </div>

      {/* Summary strip — updates dynamically with filter */}
      {!isLoading && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Portfolio Value', value: formatCurrency(filteredValue) },
            { label: 'Invested', value: formatCurrency(filteredInvested) },
            { label: 'P&L', value: formatCurrency(filteredPnl), color: filteredPnl >= 0 ? 'text-emerald-400' : 'text-red-400' },
            { label: 'Returns', value: formatPercent(filteredPnlPct), color: filteredPnlPct >= 0 ? 'text-emerald-400' : 'text-red-400' },
          ].map(({ label, value, color }) => (
            <div key={label} className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
              <p className="text-xs text-slate-500 mb-1">{label}</p>
              <p className={cn('text-base font-bold font-mono', color || 'text-slate-100')}>{value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <Input className="pl-9 h-9 text-sm" placeholder="Search holdings..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="flex gap-1.5 bg-slate-800 rounded-lg p-1">
          {['ALL', 'STOCK', 'MUTUAL_FUND', 'ETF'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn('px-2.5 py-1 text-xs rounded-md transition-colors font-medium', filter === f ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-100')}
            >
              {f === 'ALL' ? 'All' : f === 'MUTUAL_FUND' ? 'Mutual Funds' : f}
            </button>
          ))}
        </div>
      </div>

      {/* Holdings */}
      {isLoading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => <div key={i} className="h-20 skeleton rounded-xl" />)}
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-16 flex flex-col items-center gap-3">
            <p className="text-slate-400 text-sm">{holdings.length === 0 ? 'No holdings yet. Add your first stock or mutual fund.' : 'No results match your search.'}</p>
            {holdings.length === 0 && (
              <Button size="sm" onClick={() => setAddOpen(true)} className="gap-2">
                <Plus className="w-4 h-4" />Add First Holding
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((h) => (
            <Card key={h.id} className="hover:border-slate-700 transition-colors">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center text-sm font-bold text-indigo-400 flex-shrink-0">
                      {h.symbol.slice(0, 2)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-semibold text-slate-100 truncate">{h.name}</p>
                        <Badge variant="outline" className="text-[10px]">
                          {h.assetType === 'MUTUAL_FUND' ? 'MF' : h.assetType}
                        </Badge>
                        {h.isSIP && <Badge variant="default" className="text-[10px]">SIP</Badge>}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">{h.symbol} · {h.quantity} units @ {formatCurrency(h.avgBuyPrice)}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-6 flex-shrink-0">
                    <div className="text-right hidden sm:block">
                      <p className="text-xs text-slate-500">Current</p>
                      <p className="text-sm font-semibold font-mono text-slate-100">{formatCurrency(h.currentValue)}</p>
                      <div className={cn('flex items-center justify-end gap-1 mt-0.5', h.dayChangePercent >= 0 ? 'text-emerald-400' : 'text-red-400')}>
                        {h.dayChangePercent >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                        <span className="text-xs">{formatPercent(h.dayChangePercent)}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-500">P&L</p>
                      <p className={cn('text-sm font-semibold font-mono', h.pnl >= 0 ? 'text-emerald-400' : 'text-red-400')}>
                        {h.pnl >= 0 ? '+' : ''}{formatCurrency(h.pnl)}
                      </p>
                      <p className={cn('text-xs', h.pnlPercent >= 0 ? 'text-emerald-400/70' : 'text-red-400/70')}>
                        {formatPercent(h.pnlPercent)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Link href={`/asset/${encodeURIComponent(h.symbol)}?type=${h.assetType}&exchange=${h.exchange || ''}`}>
                        <Button variant="ghost" size="icon-sm" title="View Details">
                          <ArrowUpRight className="w-4 h-4 text-slate-400" />
                        </Button>
                      </Link>
                      <Button variant="ghost" size="icon-sm" title="Buy More" onClick={() => { setPrefill({ symbol: h.symbol, name: h.name, assetType: h.assetType, exchange: h.exchange || 'NSE' }); setAddOpen(true) }}>
                        <Plus className="w-4 h-4 text-slate-400 hover:text-emerald-400" />
                      </Button>
                      <Button variant="ghost" size="icon-sm" title="Delete" onClick={() => handleDelete(h.id, h.name)}>
                        <Trash2 className="w-4 h-4 text-slate-600 hover:text-red-400" />
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <AddHoldingModal open={addOpen} onOpenChange={(v) => { setAddOpen(v); if (!v) setPrefill(undefined) }} prefill={prefill} />
      <CSVImportModal open={csvOpen} onOpenChange={setCsvOpen} />
    </div>
  )
}
