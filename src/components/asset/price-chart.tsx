'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { CandleData } from '@/types'

const RANGES = [
  { label: '1M', value: '1mo' },
  { label: '3M', value: '3mo' },
  { label: '6M', value: '6mo' },
  { label: '1Y', value: '1y' },
  { label: '2Y', value: '2y' },
  { label: '5Y', value: '5y' },
] as const

export function PriceChart({ symbol, assetType, exchange }: { symbol: string; assetType?: string; exchange?: string }) {
  const [range, setRange] = useState<string>('1y')

  const { data: candles, isLoading } = useQuery<CandleData[]>({
    queryKey: ['historical', symbol, range],
    queryFn: async () => {
      const res = await fetch(`/api/market/historical?symbol=${symbol}&range=${range}&assetType=${assetType || ''}&exchange=${exchange || ''}`)
      const d = await res.json()
      return d.candles || []
    },
    staleTime: 3_600_000,
  })

  const chartData = (candles || []).map((c) => ({
    date: new Date(c.time).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: range === '5y' ? '2-digit' : undefined }),
    price: c.close,
    volume: c.volume,
  }))

  const minPrice = chartData.length ? Math.min(...chartData.map((d) => d.price)) * 0.98 : 0
  const maxPrice = chartData.length ? Math.max(...chartData.map((d) => d.price)) * 1.02 : 100

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle>Price History</CardTitle>
        <div className="flex gap-1 bg-slate-800 rounded-lg p-1">
          {RANGES.map(({ label, value }) => (
            <button
              key={value}
              onClick={() => setRange(value)}
              className={cn('px-2 py-1 text-xs font-medium rounded-md transition-colors', range === value ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-100')}
            >
              {label}
            </button>
          ))}
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="h-64 skeleton rounded-lg" />
        ) : chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={chartData} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
              <defs>
                <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 11 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
              <YAxis domain={[minPrice, maxPrice]} tick={{ fill: '#64748b', fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={(v) => `₹${v.toLocaleString('en-IN')}`} width={70} />
              <Tooltip
                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '12px', fontSize: '12px' }}
                labelStyle={{ color: '#94a3b8' }}
                formatter={(v) => [`₹${Number(v).toLocaleString('en-IN')}`, 'Price']}
              />
              <Area type="monotone" dataKey="price" stroke="#6366f1" strokeWidth={2} fill="url(#colorPrice)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-64 flex items-center justify-center text-slate-500 text-sm">No price data available</div>
        )}
      </CardContent>
    </Card>
  )
}
