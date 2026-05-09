'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, TrendingUp, TrendingDown, RefreshCw, Brain } from 'lucide-react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { PriceChart } from './price-chart'
import { TechnicalCard } from './technical-card'
import { FundamentalCard } from './fundamental-card'
import { AiRecommendationCard } from './ai-recommendation-card'
import { formatCurrency, formatPercent, cn } from '@/lib/utils'
import { Quote, TechnicalData, FundamentalData } from '@/types'

interface AssetDetailClientProps {
  symbol: string
  assetType?: string
  exchange?: string
}

export function AssetDetailClient({ symbol, assetType, exchange }: AssetDetailClientProps) {
  const [aiLoading, setAiLoading] = useState(false)
  const [aiRec, setAiRec] = useState<Record<string, unknown> | null>(null)

  const { data: quote } = useQuery<Quote>({
    queryKey: ['quote', symbol],
    queryFn: async () => {
      const res = await fetch(`/api/market/quote?symbol=${symbol}&assetType=${assetType}&exchange=${exchange || ''}`)
      if (!res.ok) throw new Error('Failed')
      return res.json()
    },
    refetchInterval: 60_000,
  })

  const { data: analysis } = useQuery<{ fundamental: FundamentalData | null; technical: TechnicalData | null }>({
    queryKey: ['analysis', symbol],
    queryFn: async () => {
      const res = await fetch(`/api/analysis/${symbol}?assetType=${assetType}&exchange=${exchange || ''}`)
      if (!res.ok) throw new Error('Failed')
      return res.json()
    },
    staleTime: 3_600_000,
  })

  const fetchAiRec = async () => {
    setAiLoading(true)
    try {
      const res = await fetch('/api/ai/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ symbol, name: quote?.name || symbol, assetType, exchange, avgBuyPrice: quote?.price }),
      })
      const data = await res.json()
      setAiRec(data.recommendation)
    } finally {
      setAiLoading(false)
    }
  }

  const positive = (quote?.changePercent || 0) >= 0

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Back + header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <Link href="/portfolio">
            <Button variant="ghost" size="icon-sm"><ArrowLeft className="w-4 h-4" /></Button>
          </Link>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-bold text-slate-100">{quote?.name || symbol}</h1>
              <Badge variant="outline">{symbol}</Badge>
              {exchange && <Badge variant="secondary">{exchange}</Badge>}
            </div>
            {quote && (
              <div className="flex items-center gap-3 mt-2">
                <span className="text-3xl font-bold font-mono text-slate-100">{formatCurrency(quote.price)}</span>
                <div className={cn('flex items-center gap-1', positive ? 'text-emerald-400' : 'text-red-400')}>
                  {positive ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                  <span className="text-sm font-medium">{formatPercent(quote.changePercent)}</span>
                  <span className="text-sm">({positive ? '+' : ''}{formatCurrency(quote.change)})</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {!aiRec && (
          <Button onClick={fetchAiRec} disabled={aiLoading} size="sm" className="gap-2 flex-shrink-0">
            {aiLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Brain className="w-4 h-4" />}
            <span className="hidden sm:block">{aiLoading ? 'Analyzing...' : 'AI Analysis'}</span>
          </Button>
        )}
      </div>

      {/* Quick stats */}
      {quote && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
          {[
            { label: 'Open', value: formatCurrency(quote.open) },
            { label: 'High', value: formatCurrency(quote.high) },
            { label: 'Low', value: formatCurrency(quote.low) },
            { label: 'Prev Close', value: formatCurrency(quote.previousClose) },
            { label: '52W High', value: quote.week52High ? formatCurrency(quote.week52High) : '—' },
            { label: '52W Low', value: quote.week52Low ? formatCurrency(quote.week52Low) : '—' },
          ].map(({ label, value }) => (
            <div key={label} className="p-3 rounded-xl bg-slate-900 border border-slate-800">
              <p className="text-xs text-slate-500 mb-1">{label}</p>
              <p className="text-sm font-semibold font-mono text-slate-100">{value}</p>
            </div>
          ))}
        </div>
      )}

      {/* AI Recommendation */}
      {aiRec && <AiRecommendationCard recommendation={aiRec} onRefresh={fetchAiRec} loading={aiLoading} />}

      {/* Charts + Analysis */}
      <Tabs defaultValue="chart">
        <TabsList>
          <TabsTrigger value="chart">Price Chart</TabsTrigger>
          <TabsTrigger value="technical">Technical</TabsTrigger>
          <TabsTrigger value="fundamental">Fundamental</TabsTrigger>
        </TabsList>
        <TabsContent value="chart">
          <PriceChart symbol={symbol} assetType={assetType} exchange={exchange} />
        </TabsContent>
        <TabsContent value="technical">
          <TechnicalCard data={analysis?.technical} />
        </TabsContent>
        <TabsContent value="fundamental">
          <FundamentalCard data={analysis?.fundamental} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
