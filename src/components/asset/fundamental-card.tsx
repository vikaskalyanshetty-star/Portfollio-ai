'use client'

import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { FundamentalData } from '@/types'
import { CheckCircle, AlertTriangle, XCircle } from 'lucide-react'

function MetricRow({ label, value, good, bad, suffix = '' }: { label: string; value?: number | string; good?: boolean; bad?: boolean; suffix?: string }) {
  if (value == null) return null
  return (
    <div className="flex items-center justify-between py-2 border-b border-slate-800/50 last:border-0">
      <span className="text-sm text-slate-400">{label}</span>
      <div className="flex items-center gap-2">
        {good && <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />}
        {bad && <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />}
        <span className="text-sm font-medium text-slate-100 font-mono">
          {typeof value === 'number' ? value.toFixed(2) : value}{suffix}
        </span>
      </div>
    </div>
  )
}

export function FundamentalCard({ data }: { data?: FundamentalData | null }) {
  if (!data) return (
    <Card>
      <CardContent className="py-12 text-center text-sm text-slate-500">
        Fundamental data unavailable for this asset.
      </CardContent>
    </Card>
  )

  const valBadge = data.valuationStatus === 'UNDERVALUED'
    ? { variant: 'success' as const, label: 'Undervalued' }
    : data.valuationStatus === 'OVERVALUED'
    ? { variant: 'destructive' as const, label: 'Overvalued' }
    : { variant: 'default' as const, label: 'Fairly Valued' }

  return (
    <div className="grid sm:grid-cols-2 gap-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Valuation</CardTitle>
            <Badge variant={valBadge.variant}>{valBadge.label}</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <MetricRow label="P/E Ratio" value={data.pe} good={data.pe != null && data.pe < 20} bad={data.pe != null && data.pe > 40} />
          <MetricRow label="P/B Ratio" value={data.pb} good={data.pb != null && data.pb < 2} bad={data.pb != null && data.pb > 5} />
          <MetricRow label="EPS" value={data.eps} suffix="₹" />
          <MetricRow label="Book Value" value={data.bookValue} suffix="₹" />
          <MetricRow label="Dividend Yield" value={data.dividendYield} suffix="%" />
          {data.intrinsicValue && (
            <div className="mt-3 p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20">
              <p className="text-xs text-slate-400 mb-1">Graham Number (Intrinsic Value)</p>
              <p className="text-lg font-bold text-indigo-400">₹{data.intrinsicValue.toFixed(2)}</p>
              {data.fairValueLow && data.fairValueHigh && (
                <p className="text-xs text-slate-500 mt-1">Fair range: ₹{data.fairValueLow.toFixed(0)} – ₹{data.fairValueHigh.toFixed(0)}</p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Quality & Growth</CardTitle></CardHeader>
        <CardContent>
          <MetricRow label="ROE" value={data.roe} suffix="%" good={data.roe != null && data.roe > 15} bad={data.roe != null && data.roe < 8} />
          <MetricRow label="ROCE" value={data.roce} suffix="%" good={data.roce != null && data.roce > 15} />
          <MetricRow label="Debt/Equity" value={data.debtToEquity} good={data.debtToEquity != null && data.debtToEquity < 0.5} bad={data.debtToEquity != null && data.debtToEquity > 2} />
          <MetricRow label="Revenue Growth" value={data.revenueGrowth} suffix="%" good={data.revenueGrowth != null && data.revenueGrowth > 10} bad={data.revenueGrowth != null && data.revenueGrowth < 0} />
          <MetricRow label="Profit Growth" value={data.profitGrowth} suffix="%" good={data.profitGrowth != null && data.profitGrowth > 10} bad={data.profitGrowth != null && data.profitGrowth < 0} />
          {data.marketCap && (
            <MetricRow
              label="Market Cap"
              value={data.marketCap >= 1e12 ? `₹${(data.marketCap / 1e12).toFixed(2)}T` : data.marketCap >= 1e9 ? `₹${(data.marketCap / 1e9).toFixed(2)}B` : `₹${(data.marketCap / 1e7).toFixed(2)}Cr`}
            />
          )}
          <MetricRow label="Promoter Holding" value={data.promoterHolding} suffix="%" good={data.promoterHolding != null && data.promoterHolding > 50} />
          <MetricRow label="FII Holding" value={data.fiiHolding} suffix="%" />
        </CardContent>
      </Card>
    </div>
  )
}
