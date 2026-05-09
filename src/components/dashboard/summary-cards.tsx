'use client'

import { TrendingUp, TrendingDown, DollarSign, Activity } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { formatCurrency, formatPercent, getColorForChange } from '@/lib/utils'
import { cn } from '@/lib/utils'

interface SummaryCardsProps {
  summary?: {
    totalValue: number
    totalInvested: number
    totalPnl: number
    totalPnlPercent: number
    dayGain: number
    dayGainPercent: number
    cagr: number
  }
}

export function SummaryCards({ summary }: SummaryCardsProps) {
  if (!summary) return null
  const { totalValue, totalInvested, totalPnl, totalPnlPercent, dayGain, dayGainPercent, cagr } = summary

  const cards = [
    {
      label: 'Portfolio Value',
      value: formatCurrency(totalValue),
      sub: `Invested: ${formatCurrency(totalInvested)}`,
      icon: DollarSign,
      iconBg: 'bg-indigo-500/10',
      iconColor: 'text-indigo-400',
    },
    {
      label: 'Total P&L',
      value: formatCurrency(totalPnl),
      sub: formatPercent(totalPnlPercent),
      icon: totalPnl >= 0 ? TrendingUp : TrendingDown,
      iconBg: totalPnl >= 0 ? 'bg-emerald-500/10' : 'bg-red-500/10',
      iconColor: totalPnl >= 0 ? 'text-emerald-400' : 'text-red-400',
      valueColor: getColorForChange(totalPnl),
    },
    {
      label: "Today's Gain",
      value: formatCurrency(dayGain),
      sub: formatPercent(dayGainPercent),
      icon: Activity,
      iconBg: dayGain >= 0 ? 'bg-emerald-500/10' : 'bg-red-500/10',
      iconColor: dayGain >= 0 ? 'text-emerald-400' : 'text-red-400',
      valueColor: getColorForChange(dayGain),
    },
    {
      label: 'CAGR',
      value: `${cagr >= 0 ? '+' : ''}${cagr.toFixed(1)}%`,
      sub: 'Annualised returns',
      icon: TrendingUp,
      iconBg: 'bg-cyan-500/10',
      iconColor: 'text-cyan-400',
      valueColor: getColorForChange(cagr),
    },
  ]

  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map(({ label, value, sub, icon: Icon, iconBg, iconColor, valueColor }) => (
        <Card key={label} className="card-border-gradient">
          <CardContent className="pt-5">
            <div className="flex items-start justify-between mb-3">
              <div className={cn('flex items-center justify-center w-10 h-10 rounded-xl', iconBg)}>
                <Icon className={cn('w-5 h-5', iconColor)} />
              </div>
            </div>
            <p className="text-xs text-slate-500 mb-1">{label}</p>
            <p className={cn('text-xl font-bold font-mono', valueColor || 'text-slate-100')}>{value}</p>
            <p className={cn('text-xs mt-1', getColorForChange(0))} style={{ color: valueColor ? 'inherit' : undefined }}>
              <span className={getColorForChange(parseFloat(sub) || 0)}>{sub}</span>
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
