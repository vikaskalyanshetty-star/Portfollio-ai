'use client'

import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Shield, TrendingUp, PieChart, AlertTriangle } from 'lucide-react'
import { cn } from '@/lib/utils'

interface PortfolioHealthWidgetProps {
  summary?: {
    riskScore: number
    diversificationScore: number
    cagr: number
  }
}

function ScoreRow({ icon: Icon, label, score, color }: { icon: React.ElementType; label: string; score: number; color: string }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Icon className={cn('w-3.5 h-3.5', color)} />
          <span className="text-xs text-slate-400">{label}</span>
        </div>
        <span className={cn('text-xs font-semibold', color)}>{score}/100</span>
      </div>
      <Progress
        value={score}
        className="h-1.5"
        indicatorClassName={
          score >= 70 ? 'bg-emerald-500' : score >= 40 ? 'bg-amber-500' : 'bg-red-500'
        }
      />
    </div>
  )
}

export function PortfolioHealthWidget({ summary }: PortfolioHealthWidgetProps) {
  if (!summary) return null
  const { riskScore, diversificationScore, cagr } = summary
  const healthScore = Math.round((riskScore + diversificationScore) / 2)
  const cagrScore = Math.min(100, Math.max(0, cagr * 3))

  const rating =
    healthScore >= 75 ? { label: 'Excellent', color: 'text-emerald-400', bg: 'bg-emerald-500/10' } :
    healthScore >= 55 ? { label: 'Good', color: 'text-blue-400', bg: 'bg-blue-500/10' } :
    healthScore >= 35 ? { label: 'Average', color: 'text-amber-400', bg: 'bg-amber-500/10' } :
    { label: 'Needs Work', color: 'text-red-400', bg: 'bg-red-500/10' }

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Portfolio Health</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* Overall score */}
        <div className="flex items-center justify-between p-4 rounded-xl bg-slate-800/50">
          <div>
            <p className="text-xs text-slate-500 mb-1">Overall Score</p>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-slate-100">{healthScore}</span>
              <span className="text-xs text-slate-500">/100</span>
            </div>
          </div>
          <div className={cn('px-3 py-1.5 rounded-full text-xs font-semibold', rating.bg, rating.color)}>
            {rating.label}
          </div>
        </div>

        {/* Score breakdown */}
        <div className="space-y-3">
          <ScoreRow icon={Shield} label="Risk Management" score={riskScore} color="text-indigo-400" />
          <ScoreRow icon={PieChart} label="Diversification" score={diversificationScore} color="text-cyan-400" />
          <ScoreRow icon={TrendingUp} label="Return Performance" score={cagrScore} color="text-emerald-400" />
        </div>

        {/* Suggestions */}
        {diversificationScore < 50 && (
          <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
            <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-amber-300">Consider adding more sectors to improve diversification.</p>
          </div>
        )}
        {riskScore < 40 && (
          <div className="flex items-start gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20">
            <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-red-300">High concentration risk detected. Review top holdings.</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
