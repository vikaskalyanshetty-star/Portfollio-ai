'use client'

import Link from 'next/link'
import { ArrowUpRight, TrendingUp, TrendingDown } from 'lucide-react'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatCurrency, formatPercent, cn } from '@/lib/utils'
import { Holding, Quote } from '@/types'

interface HoldingsTableProps {
  holdings: Holding[]
  quotes: Record<string, Quote>
}

export function HoldingsTable({ holdings, quotes }: HoldingsTableProps) {
  const enriched = holdings.map((h) => {
    const q = quotes[h.symbol]
    const currentPrice = q?.price || h.avgBuyPrice
    const currentValue = currentPrice * h.quantity
    const investedValue = h.avgBuyPrice * h.quantity
    const pnl = currentValue - investedValue
    const pnlPercent = investedValue > 0 ? (pnl / investedValue) * 100 : 0
    return { ...h, currentPrice, currentValue, pnl, pnlPercent, dayChangePercent: q?.changePercent || 0 }
  }).sort((a, b) => b.currentValue - a.currentValue)

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle>Holdings</CardTitle>
        <Link href="/portfolio" className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors">
          View all →
        </Link>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-800">
                <th className="text-left py-3 px-5 text-xs font-medium text-slate-500">Asset</th>
                <th className="text-right py-3 px-5 text-xs font-medium text-slate-500">Price</th>
                <th className="text-right py-3 px-5 text-xs font-medium text-slate-500 hidden sm:table-cell">Qty</th>
                <th className="text-right py-3 px-5 text-xs font-medium text-slate-500">Value</th>
                <th className="text-right py-3 px-5 text-xs font-medium text-slate-500">P&L</th>
                <th className="text-right py-3 px-5 text-xs font-medium text-slate-500 hidden md:table-cell">Day</th>
                <th className="py-3 px-5 hidden lg:table-cell" />
              </tr>
            </thead>
            <tbody>
              {enriched.map((h) => (
                <tr key={h.id} className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors">
                  <td className="py-3.5 px-5">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-indigo-500/10 flex items-center justify-center text-xs font-bold text-indigo-400 flex-shrink-0">
                        {h.symbol.slice(0, 2)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-100 truncate max-w-[160px]">{h.name}</p>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-slate-500">{h.symbol}</span>
                          <Badge variant={h.assetType === 'MUTUAL_FUND' ? 'default' : 'secondary'} className="text-[10px] py-0 px-1.5 hidden sm:inline-flex">
                            {h.assetType === 'MUTUAL_FUND' ? 'MF' : h.assetType}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <p className="text-sm font-mono text-slate-200">{formatCurrency(h.currentPrice)}</p>
                  </td>
                  <td className="py-3.5 px-5 text-right hidden sm:table-cell">
                    <p className="text-sm text-slate-400">{h.quantity}</p>
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <p className="text-sm font-mono text-slate-200">{formatCurrency(h.currentValue)}</p>
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <p className={cn('text-sm font-medium', h.pnl >= 0 ? 'text-emerald-400' : 'text-red-400')}>
                      {h.pnl >= 0 ? '+' : ''}{formatCurrency(h.pnl)}
                    </p>
                    <p className={cn('text-xs', h.pnlPercent >= 0 ? 'text-emerald-400/70' : 'text-red-400/70')}>
                      {formatPercent(h.pnlPercent)}
                    </p>
                  </td>
                  <td className="py-3.5 px-5 text-right hidden md:table-cell">
                    <div className={cn('flex items-center justify-end gap-1', h.dayChangePercent >= 0 ? 'text-emerald-400' : 'text-red-400')}>
                      {h.dayChangePercent >= 0 ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                      <span className="text-xs">{formatPercent(h.dayChangePercent)}</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-5 hidden lg:table-cell">
                    <Link href={`/asset/${encodeURIComponent(h.symbol)}`} className="text-slate-600 hover:text-indigo-400 transition-colors">
                      <ArrowUpRight className="w-4 h-4" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}
