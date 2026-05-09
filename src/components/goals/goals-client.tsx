'use client'

import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, Target } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Progress } from '@/components/ui/progress'
import { toast } from '@/components/ui/toaster'
import { formatCurrency } from '@/lib/utils'

const CATEGORIES = ['Retirement', 'House', 'Education', 'Emergency Fund', 'Travel', 'Wedding', 'Other']
const EMOJIS: Record<string, string> = {
  Retirement: '🏖️', House: '🏠', Education: '🎓', 'Emergency Fund': '🛡️', Travel: '✈️', Wedding: '💍', Other: '🎯',
}

export function GoalsClient() {
  const qc = useQueryClient()
  const [addOpen, setAddOpen] = useState(false)
  const [form, setForm] = useState({ name: '', targetAmount: '', targetDate: '', monthlyTarget: '', category: 'Other' })

  const { data, isLoading } = useQuery({
    queryKey: ['goals'],
    queryFn: async () => {
      const res = await fetch('/api/goals')
      return res.json()
    },
  })

  const { data: portfolioData } = useQuery({
    queryKey: ['portfolio'],
    queryFn: async () => {
      const res = await fetch('/api/portfolio')
      return res.json()
    },
  })

  const goals = data?.goals || []
  const totalPortfolioValue = portfolioData?.summary?.totalValue || 0

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    const res = await fetch('/api/goals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        targetAmount: parseFloat(form.targetAmount),
        monthlyTarget: form.monthlyTarget ? parseFloat(form.monthlyTarget) : undefined,
      }),
    })
    if (res.ok) {
      toast({ title: 'Goal created!', variant: 'success' })
      qc.invalidateQueries({ queryKey: ['goals'] })
      setAddOpen(false)
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Goals</h1>
          <p className="text-sm text-slate-500 mt-1">Track your financial milestones</p>
        </div>
        <Button size="sm" className="gap-2" onClick={() => setAddOpen(true)}>
          <Plus className="w-4 h-4" />Add Goal
        </Button>
      </div>

      {isLoading ? (
        <div className="grid sm:grid-cols-2 gap-4">{[...Array(3)].map((_, i) => <div key={i} className="h-40 skeleton rounded-xl" />)}</div>
      ) : goals.length === 0 ? (
        <Card>
          <CardContent className="py-16 flex flex-col items-center gap-3">
            <Target className="w-12 h-12 text-slate-600" />
            <p className="text-slate-400 text-sm">No goals yet. Set financial targets to track progress.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {goals.map((g: { id: string; name: string; targetAmount: number; currentAmount: number; targetDate: string; monthlyTarget?: number; category?: string }) => {
            const progress = g.targetAmount > 0 ? Math.min(100, (g.currentAmount / g.targetAmount) * 100) : 0
            const remaining = g.targetAmount - g.currentAmount
            const daysLeft = Math.max(0, Math.floor((new Date(g.targetDate).getTime() - Date.now()) / 86400000))
            const emoji = EMOJIS[g.category || 'Other'] || '🎯'

            return (
              <Card key={g.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">{emoji}</span>
                      <div>
                        <CardTitle>{g.name}</CardTitle>
                        <p className="text-xs text-slate-500">{g.category} · {daysLeft} days left</p>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-indigo-400">{progress.toFixed(1)}%</span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Progress value={progress} indicatorClassName={progress >= 100 ? 'bg-emerald-500' : progress >= 60 ? 'bg-indigo-500' : 'bg-amber-500'} />
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">Current: <span className="text-slate-100 font-mono">{formatCurrency(g.currentAmount)}</span></span>
                    <span className="text-slate-400">Target: <span className="text-slate-100 font-mono">{formatCurrency(g.targetAmount)}</span></span>
                  </div>
                  {remaining > 0 && (
                    <p className="text-xs text-slate-500">Remaining: <span className="text-slate-300">{formatCurrency(remaining)}</span></p>
                  )}
                  {g.monthlyTarget && (
                    <p className="text-xs text-slate-500">Monthly target: <span className="text-indigo-400">{formatCurrency(g.monthlyTarget)}</span></p>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Create Goal</DialogTitle></DialogHeader>
          <form onSubmit={handleAdd} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Goal Name</Label>
              <Input placeholder="e.g. Buy a house" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Target Amount (₹)</Label>
                <Input type="number" placeholder="1000000" value={form.targetAmount} onChange={(e) => setForm((f) => ({ ...f, targetAmount: e.target.value }))} required />
              </div>
              <div className="space-y-1.5">
                <Label>Target Date</Label>
                <Input type="date" value={form.targetDate} onChange={(e) => setForm((f) => ({ ...f, targetDate: e.target.value }))} required />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Monthly Target (₹, optional)</Label>
                <Input type="number" placeholder="10000" value={form.monthlyTarget} onChange={(e) => setForm((f) => ({ ...f, monthlyTarget: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Category</Label>
                <select
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                  className="flex h-10 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100"
                >
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <Button type="submit" className="w-full">Create Goal</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
