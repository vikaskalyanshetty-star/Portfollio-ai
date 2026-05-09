'use client'

import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Bell, Plus, Trash2, CheckCircle, Clock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { toast } from '@/components/ui/toaster'
import { cn } from '@/lib/utils'
import { Alert } from '@/types'

const ALERT_TYPE_LABELS: Record<string, string> = {
  PRICE: 'Price Alert', RSI: 'RSI Alert', STOP_LOSS: 'Stop Loss',
  TARGET_PRICE: 'Target Price', SIP_REMINDER: 'SIP Reminder', EARNINGS: 'Earnings Alert',
}

export function AlertsClient() {
  const qc = useQueryClient()
  const [addOpen, setAddOpen] = useState(false)
  const [form, setForm] = useState({ symbol: '', name: '', alertType: 'PRICE', condition: 'above', targetValue: '', message: '' })

  const { data, isLoading } = useQuery({
    queryKey: ['alerts'],
    queryFn: async () => {
      const res = await fetch('/api/alerts')
      return res.json()
    },
  })

  const alerts: Alert[] = data?.alerts || []
  const active = alerts.filter((a) => a.isActive && !a.triggered)
  const triggered = alerts.filter((a) => a.triggered)

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    const res = await fetch('/api/alerts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, targetValue: parseFloat(form.targetValue) }),
    })
    if (res.ok) {
      toast({ title: 'Alert created', variant: 'success' })
      qc.invalidateQueries({ queryKey: ['alerts'] })
      setAddOpen(false)
      setForm({ symbol: '', name: '', alertType: 'PRICE', condition: 'above', targetValue: '', message: '' })
    }
  }

  const handleDelete = async (id: string) => {
    await fetch(`/api/alerts?id=${id}`, { method: 'DELETE' })
    qc.invalidateQueries({ queryKey: ['alerts'] })
    toast({ title: 'Alert deleted', variant: 'success' })
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Alerts</h1>
          <p className="text-sm text-slate-500 mt-1">{active.length} active alerts</p>
        </div>
        <Button size="sm" className="gap-2" onClick={() => setAddOpen(true)}>
          <Plus className="w-4 h-4" />Create Alert
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">{[...Array(3)].map((_, i) => <div key={i} className="h-16 skeleton rounded-xl" />)}</div>
      ) : alerts.length === 0 ? (
        <Card>
          <CardContent className="py-16 flex flex-col items-center gap-3">
            <Bell className="w-12 h-12 text-slate-600" />
            <p className="text-slate-400 text-sm">No alerts yet. Create price, RSI, or stop-loss alerts.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {active.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-slate-400 mb-3 flex items-center gap-2">
                <Clock className="w-4 h-4" />Active Alerts ({active.length})
              </h2>
              <div className="space-y-2">
                {active.map((a) => (
                  <AlertRow key={a.id} alert={a} onDelete={handleDelete} />
                ))}
              </div>
            </div>
          )}
          {triggered.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-slate-400 mb-3 flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-400" />Triggered ({triggered.length})
              </h2>
              <div className="space-y-2">
                {triggered.map((a) => (
                  <AlertRow key={a.id} alert={a} onDelete={handleDelete} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Add Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Alert</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAdd} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Symbol</Label>
                <Input placeholder="e.g. RELIANCE" value={form.symbol} onChange={(e) => setForm((f) => ({ ...f, symbol: e.target.value.toUpperCase() }))} required />
              </div>
              <div className="space-y-1.5">
                <Label>Name</Label>
                <Input placeholder="e.g. Reliance Industries" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Alert Type</Label>
              <Select value={form.alertType} onValueChange={(v) => setForm((f) => ({ ...f, alertType: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(ALERT_TYPE_LABELS).map(([v, l]) => (
                    <SelectItem key={v} value={v}>{l}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Condition</Label>
                <Select value={form.condition} onValueChange={(v) => setForm((f) => ({ ...f, condition: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="above">Price goes above</SelectItem>
                    <SelectItem value="below">Price goes below</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Target Value</Label>
                <Input type="number" step="0.01" placeholder="e.g. 2500" value={form.targetValue} onChange={(e) => setForm((f) => ({ ...f, targetValue: e.target.value }))} required />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Note (optional)</Label>
              <Input placeholder="Reason for this alert" value={form.message} onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))} />
            </div>
            <Button type="submit" className="w-full">Create Alert</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function AlertRow({ alert: a, onDelete }: { alert: Alert; onDelete: (id: string) => void }) {
  return (
    <div className={cn('flex items-center justify-between p-4 rounded-xl border transition-colors', a.triggered ? 'bg-emerald-500/5 border-emerald-500/20' : 'bg-slate-900 border-slate-800 hover:border-slate-700')}>
      <div className="flex items-center gap-3">
        <div className={cn('w-2 h-2 rounded-full flex-shrink-0', a.triggered ? 'bg-emerald-500' : 'bg-indigo-500 animate-pulse')} />
        <div>
          <div className="flex items-center gap-2">
            <p className="text-sm font-medium text-slate-100">{a.name}</p>
            <Badge variant={a.triggered ? 'success' : 'default'} className="text-[10px]">
              {ALERT_TYPE_LABELS[a.alertType] || a.alertType}
            </Badge>
          </div>
          <p className="text-xs text-slate-500">
            {a.symbol} · {a.condition} ₹{a.targetValue.toLocaleString('en-IN')}
            {a.message && ` · ${a.message}`}
          </p>
        </div>
      </div>
      <Button variant="ghost" size="icon-sm" onClick={() => onDelete(a.id)}>
        <Trash2 className="w-4 h-4 text-slate-600 hover:text-red-400" />
      </Button>
    </div>
  )
}
