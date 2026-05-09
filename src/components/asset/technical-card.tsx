'use client'

import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { TechnicalData } from '@/types'
import { cn } from '@/lib/utils'

const RSIGauge = ({ value }: { value: number }) => {
  const pct = (value / 100) * 100
  const color = value > 70 ? 'bg-red-500' : value < 30 ? 'bg-emerald-500' : 'bg-blue-500'
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs text-slate-500">
        <span>Oversold (30)</span>
        <span className="font-semibold text-slate-100">{value.toFixed(1)}</span>
        <span>Overbought (70)</span>
      </div>
      <div className="relative h-2 rounded-full bg-slate-800 overflow-hidden">
        {/* Zones */}
        <div className="absolute left-0 top-0 h-full w-[30%] bg-emerald-500/20" />
        <div className="absolute right-0 top-0 h-full w-[30%] bg-red-500/20" />
        {/* Needle */}
        <div className={cn('absolute top-0 h-full w-1 rounded-full', color)} style={{ left: `${pct - 0.5}%` }} />
      </div>
    </div>
  )
}

function MetricRow({ label, value, badge }: { label: string; value: string | number | undefined; badge?: { text: string; variant: 'success' | 'destructive' | 'default' | 'warning' } }) {
  if (value == null) return null
  return (
    <div className="flex items-center justify-between py-2 border-b border-slate-800/50 last:border-0">
      <span className="text-sm text-slate-400">{label}</span>
      <div className="flex items-center gap-2">
        {badge && <Badge variant={badge.variant}>{badge.text}</Badge>}
        <span className="text-sm font-medium text-slate-100 font-mono">{typeof value === 'number' ? value.toFixed(2) : value}</span>
      </div>
    </div>
  )
}

export function TechnicalCard({ data }: { data?: TechnicalData | null }) {
  if (!data) return (
    <Card>
      <CardContent className="py-12 text-center text-sm text-slate-500">
        Technical data unavailable. Need at least 26 days of price history.
      </CardContent>
    </Card>
  )

  const trendColor = data.trend === 'STRONG_UP' || data.trend === 'UP' ? 'success' : data.trend === 'STRONG_DOWN' || data.trend === 'DOWN' ? 'destructive' : 'default'
  const sentimentColor = data.sentiment === 'BULLISH' ? 'success' : data.sentiment === 'BEARISH' ? 'destructive' : 'default'

  return (
    <div className="grid sm:grid-cols-2 gap-4">
      <Card>
        <CardHeader><CardTitle>Momentum Indicators</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-800/50">
            <span className="text-sm text-slate-400">Sentiment</span>
            <Badge variant={sentimentColor}>{data.sentiment}</Badge>
          </div>
          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-800/50">
            <span className="text-sm text-slate-400">Trend</span>
            <Badge variant={trendColor}>{data.trend?.replace('_', ' ')}</Badge>
          </div>
          {data.breakout && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-300">
              🚀 Potential breakout detected above resistance
            </div>
          )}
          {data.rsi != null && (
            <div className="p-3 rounded-xl bg-slate-800/50">
              <p className="text-xs text-slate-500 mb-2">RSI (14)</p>
              <RSIGauge value={data.rsi} />
            </div>
          )}
          <MetricRow label="MACD" value={data.macd} />
          <MetricRow label="MACD Signal" value={data.macdSignal} />
          <MetricRow label="Momentum" value={data.momentum ? `${data.momentum.toFixed(2)}%` : undefined} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Moving Averages & Bands</CardTitle></CardHeader>
        <CardContent>
          <MetricRow label="SMA 20" value={data.sma20} />
          <MetricRow label="SMA 50" value={data.sma50} />
          <MetricRow label="SMA 200" value={data.sma200} />
          <MetricRow label="EMA 20" value={data.ema20} />
          <MetricRow label="Bollinger Upper" value={data.bollingerUpper} />
          <MetricRow label="Bollinger Middle" value={data.bollingerMiddle} />
          <MetricRow label="Bollinger Lower" value={data.bollingerLower} />
          <MetricRow label="Support" value={data.support} />
          <MetricRow label="Resistance" value={data.resistance} />
          <MetricRow label="Volume" value={data.volume?.toLocaleString('en-IN')} />
          <MetricRow label="Avg Volume (20D)" value={data.avgVolume?.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ',')} />
        </CardContent>
      </Card>
    </div>
  )
}
