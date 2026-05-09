'use client'

import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import { Brain, RefreshCw, ArrowUpRight, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { toast } from '@/components/ui/toaster'
import { getActionColor, cn } from '@/lib/utils'
import { Holding } from '@/types'

const ACTION_LABELS: Record<string, { text: string; emoji: string }> = {
  BUY: { text: 'Buy More', emoji: '📈' },
  HOLD: { text: 'Hold', emoji: '⚖️' },
  SELL: { text: 'Sell', emoji: '📉' },
  PARTIAL_PROFIT: { text: 'Book Profit', emoji: '💰' },
  HIGH_RISK: { text: 'High Risk', emoji: '⚠️' },
}

export function InsightsClient() {
  const qc = useQueryClient()
  const [analyzing, setAnalyzing] = useState<string | null>(null)
  const [allAnalyzing, setAllAnalyzing] = useState(false)

  const { data: portfolioData } = useQuery({
    queryKey: ['portfolio'],
    queryFn: async () => {
      const res = await fetch('/api/portfolio')
      return res.json()
    },
  })

  const { data: recsData, refetch: refetchRecs } = useQuery({
    queryKey: ['ai-recommendations'],
    queryFn: async () => {
      const res = await fetch('/api/ai/recommend')
      return res.json()
    },
  })

  const holdings: Holding[] = portfolioData?.holdings || []
  const quotes = portfolioData?.quotes || {}
  const recs: Record<string, unknown>[] = recsData?.recommendations || []
  const recMap = new Map(recs.map((r) => [(r.symbol as string), r]))

  const analyzeOne = async (h: Holding) => {
    setAnalyzing(h.symbol)
    try {
      await fetch('/api/ai/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          symbol: h.symbol,
          name: h.name,
          assetType: h.assetType,
          exchange: h.exchange,
          avgBuyPrice: h.avgBuyPrice,
        }),
      })
      await refetchRecs()
      toast({ title: 'Analysis complete', description: `${h.name} analyzed`, variant: 'success' })
    } catch {
      toast({ title: 'Error', description: 'Analysis failed', variant: 'error' })
    } finally {
      setAnalyzing(null)
    }
  }

  const analyzeAll = async () => {
    setAllAnalyzing(true)
    for (const h of holdings) {
      await analyzeOne(h)
      await new Promise((r) => setTimeout(r, 800)) // Rate limit
    }
    setAllAnalyzing(false)
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">AI Insights</h1>
          <p className="text-sm text-slate-500 mt-1">AI-powered analysis for every holding</p>
        </div>
        <Button onClick={analyzeAll} disabled={allAnalyzing || holdings.length === 0} className="gap-2">
          {allAnalyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Brain className="w-4 h-4" />}
          Analyze All
        </Button>
      </div>

      {/* Summary */}
      {recs.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {['BUY', 'HOLD', 'PARTIAL_PROFIT', 'SELL', 'HIGH_RISK'].map((action) => {
            const count = recs.filter((r) => r.action === action).length
            const { emoji, text } = ACTION_LABELS[action]
            return (
              <div key={action} className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-center">
                <p className="text-xl mb-1">{emoji}</p>
                <p className="text-lg font-bold text-slate-100">{count}</p>
                <p className="text-xs text-slate-500">{text}</p>
              </div>
            )
          })}
        </div>
      )}

      {/* Holdings grid */}
      {holdings.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <Brain className="w-12 h-12 text-slate-600 mx-auto mb-4" />
            <p className="text-slate-400">Add holdings to get AI-powered analysis</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {holdings.map((h) => {
            const rec = recMap.get(h.symbol)
            const q = quotes[h.symbol]
            const currentPrice = q?.price || h.avgBuyPrice
            const pnlPct = ((currentPrice - h.avgBuyPrice) / h.avgBuyPrice) * 100
            const isAnalyzing = analyzing === h.symbol
            const action = rec?.action as string | undefined

            return (
              <Card key={h.id} className={cn('transition-all', action && 'border-indigo-500/20')}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-9 h-9 rounded-xl bg-indigo-500/10 flex items-center justify-center text-xs font-bold text-indigo-400">
                        {h.symbol.slice(0, 2)}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-100 line-clamp-1">{h.name}</p>
                        <p className="text-xs text-slate-500">{h.symbol} · P&L: <span className={pnlPct >= 0 ? 'text-emerald-400' : 'text-red-400'}>{pnlPct >= 0 ? '+' : ''}{pnlPct.toFixed(1)}%</span></p>
                      </div>
                    </div>
                    {action && (
                      <span className={cn('text-xs px-2.5 py-1 rounded-full font-semibold', getActionColor(action))}>
                        {ACTION_LABELS[action]?.emoji} {ACTION_LABELS[action]?.text}
                      </span>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {rec ? (
                    <>
                      <p className="text-xs text-slate-400 line-clamp-3">{rec.summary as string}</p>
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-500">Confidence</span>
                          <span className="text-slate-300">{Math.round((rec.confidenceScore as number) * 100)}%</span>
                        </div>
                        <Progress value={Math.round((rec.confidenceScore as number) * 100)} className="h-1" />
                      </div>
                    </>
                  ) : (
                    <p className="text-xs text-slate-500">No analysis yet. Click Analyze to generate insights.</p>
                  )}
                  <div className="flex gap-2 pt-1">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 text-xs gap-1.5"
                      onClick={() => analyzeOne(h)}
                      disabled={isAnalyzing || allAnalyzing}
                    >
                      {isAnalyzing ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                      {rec ? 'Re-analyze' : 'Analyze'}
                    </Button>
                    <Link href={`/asset/${encodeURIComponent(h.symbol)}?type=${h.assetType}&exchange=${h.exchange || ''}`}>
                      <Button variant="ghost" size="icon-sm">
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      <p className="text-xs text-slate-600 text-center pb-4">
        ⚠️ AI insights are for educational purposes only. Not financial advice. Consult a SEBI-registered advisor.
      </p>
    </div>
  )
}
