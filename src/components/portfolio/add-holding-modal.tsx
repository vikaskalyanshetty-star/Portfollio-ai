'use client'

import { useState, useCallback, useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Search, Loader2, X, CheckCircle } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from '@/components/ui/toaster'
import { SearchResult } from '@/types'

interface AddHoldingModalProps {
  open: boolean
  onOpenChange: (v: boolean) => void
  prefill?: { symbol: string; name: string; assetType: string; exchange: string }
}

export function AddHoldingModal({ open, onOpenChange, prefill }: AddHoldingModalProps) {
  const qc = useQueryClient()
  const [step, setStep] = useState<'search' | 'form'>(prefill ? 'form' : 'search')
  const [query, setQuery] = useState('')
  const [searchResults, setSearchResults] = useState<SearchResult[]>([])
  const [searching, setSearching] = useState(false)
  const [selected, setSelected] = useState<SearchResult | null>(prefill ?? null)
  const [form, setForm] = useState({ quantity: '', avgBuyPrice: '', investedAmount: '', useInvested: false, buyDate: '', notes: '', isSIP: false, sipAmount: '', sipDate: '' })
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)

  const doSearch = useCallback(async (q: string) => {
    if (!q || q.length < 2) { setSearchResults([]); return }
    setSearching(true)
    try {
      const res = await fetch(`/api/market/search?q=${encodeURIComponent(q)}`)
      const data = await res.json()
      setSearchResults(data.results || [])
    } catch {
      setSearchResults([])
    } finally {
      setSearching(false)
    }
  }, [])

  useEffect(() => {
    const t = setTimeout(() => doSearch(query), 400)
    return () => clearTimeout(t)
  }, [query, doSearch])

  const handleSelect = (r: SearchResult) => {
    setSelected(r)
    setStep('form')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selected) return
    setSubmitting(true)
    try {
      const res = await fetch('/api/holdings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          symbol: selected.symbol,
          name: selected.name,
          assetType: selected.assetType,
          exchange: selected.exchange,
          sector: selected.sector,
          quantity: form.useInvested
            ? parseFloat(form.investedAmount) / parseFloat(form.avgBuyPrice)
            : parseFloat(form.quantity),
          avgBuyPrice: parseFloat(form.avgBuyPrice),
          buyDate: form.buyDate || undefined,
          notes: form.notes || undefined,
          isSIP: form.isSIP,
          sipAmount: form.isSIP && form.sipAmount ? parseFloat(form.sipAmount) : undefined,
          sipDate: form.isSIP && form.sipDate ? parseInt(form.sipDate) : undefined,
        }),
      })
      if (!res.ok) throw new Error(await res.text())
      setSuccess(true)
      qc.invalidateQueries({ queryKey: ['portfolio'] })
      toast({ title: 'Holding added!', description: `${selected.name} added to your portfolio`, variant: 'success' })
      setTimeout(() => { onOpenChange(false); reset() }, 1500)
    } catch (err) {
      toast({ title: 'Error', description: (err as Error).message, variant: 'error' })
    } finally {
      setSubmitting(false)
    }
  }

  const reset = () => {
    setStep(prefill ? 'form' : 'search'); setQuery(''); setSearchResults([]); setSelected(prefill ?? null)
    setForm({ quantity: '', avgBuyPrice: '', investedAmount: '', useInvested: false, buyDate: '', notes: '', isSIP: false, sipAmount: '', sipDate: '' })
    setSuccess(false)
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) reset(); onOpenChange(v) }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{step === 'search' ? 'Add Holding' : `Add ${selected?.name}`}</DialogTitle>
          <DialogDescription>
            {step === 'search' ? 'Search for a stock or mutual fund' : 'Enter purchase details'}
          </DialogDescription>
        </DialogHeader>

        {success ? (
          <div className="flex flex-col items-center py-8 gap-3">
            <CheckCircle className="w-12 h-12 text-emerald-400" />
            <p className="text-sm font-medium text-slate-100">Added successfully!</p>
          </div>
        ) : step === 'search' ? (
          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <Input
                className="pl-9"
                placeholder="Search stocks, MFs, ETFs... (e.g. Reliance, HDFC)"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                autoFocus
              />
              {searching && <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-slate-500" />}
            </div>

            {searchResults.length > 0 && (
              <div className="space-y-1 max-h-64 overflow-y-auto">
                {searchResults.map((r) => (
                  <button
                    key={r.symbol}
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-slate-800 transition-colors text-left"
                    onClick={() => handleSelect(r)}
                  >
                    <div>
                      <p className="text-sm font-medium text-slate-100">{r.name}</p>
                      <p className="text-xs text-slate-500">{r.symbol} · {r.exchange}</p>
                    </div>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-slate-700 text-slate-400">
                      {r.assetType === 'MUTUAL_FUND' ? 'MF' : r.assetType}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {query.length >= 2 && !searching && searchResults.length === 0 && (
              <p className="text-sm text-slate-500 text-center py-4">No results found. Try a different search term.</p>
            )}

            {/* Manual entry fallback */}
            <div className="border-t border-slate-800 pt-3">
              <p className="text-xs text-slate-500 mb-2">Can&apos;t find it? Add manually:</p>
              <Button
                variant="outline"
                size="sm"
                className="w-full text-xs"
                onClick={() => {
                  setSelected({ symbol: query.toUpperCase(), name: query, exchange: 'NSE', assetType: 'STOCK' })
                  setStep('form')
                }}
                disabled={!query}
              >
                Add &ldquo;{query}&rdquo; manually
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center justify-between p-3 rounded-lg bg-slate-800">
              <div>
                <p className="text-sm font-medium text-slate-100">{selected?.name}</p>
                <p className="text-xs text-slate-500">{selected?.symbol} · {selected?.exchange}</p>
              </div>
              <button type="button" onClick={() => setStep('search')} className="text-slate-500 hover:text-slate-300">
                <X className="w-4 h-4" />
              </button>
            </div>

            {selected?.assetType === 'MUTUAL_FUND' && (
              <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-800">
                <input
                  type="checkbox"
                  id="isSIP"
                  checked={form.isSIP}
                  onChange={(e) => setForm((f) => ({ ...f, isSIP: e.target.checked }))}
                  className="rounded border-slate-600"
                />
                <Label htmlFor="isSIP">This is a SIP investment</Label>
              </div>
            )}

            {/* Input mode toggle */}
            <div className="flex gap-1.5 bg-slate-800 rounded-lg p-1">
              {['qty', 'invested'].map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, useInvested: mode === 'invested' }))}
                  className={`flex-1 py-1 text-xs rounded-md font-medium transition-colors ${!form.useInvested && mode === 'qty' || form.useInvested && mode === 'invested' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}
                >
                  {mode === 'qty' ? 'Qty + Price' : 'Invested Amount'}
                </button>
              ))}
            </div>

            {form.useInvested ? (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Amount Invested (₹)</Label>
                  <Input type="number" step="0.01" placeholder="e.g. 50000" value={form.investedAmount} onChange={(e) => setForm((f) => ({ ...f, investedAmount: e.target.value }))} required />
                </div>
                <div className="space-y-1.5">
                  <Label>Avg NAV / Buy Price (₹)</Label>
                  <Input type="number" step="0.01" placeholder="e.g. 45.50" value={form.avgBuyPrice} onChange={(e) => setForm((f) => ({ ...f, avgBuyPrice: e.target.value }))} required />
                </div>
                {form.investedAmount && form.avgBuyPrice && (
                  <p className="col-span-2 text-xs text-slate-500">
                    Units: {(parseFloat(form.investedAmount) / parseFloat(form.avgBuyPrice)).toFixed(4)}
                  </p>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Quantity / Units</Label>
                  <Input type="number" step="0.001" min="0.001" placeholder="e.g. 10" value={form.quantity} onChange={(e) => setForm((f) => ({ ...f, quantity: e.target.value }))} required />
                </div>
                <div className="space-y-1.5">
                  <Label>Avg Buy Price (₹)</Label>
                  <Input type="number" step="0.01" min="0.01" placeholder="e.g. 2500" value={form.avgBuyPrice} onChange={(e) => setForm((f) => ({ ...f, avgBuyPrice: e.target.value }))} required />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <Label>Purchase Date (optional)</Label>
              <Input
                type="date"
                value={form.buyDate}
                onChange={(e) => setForm((f) => ({ ...f, buyDate: e.target.value }))}
              />
            </div>

            {form.isSIP && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>SIP Amount (₹)</Label>
                  <Input type="number" placeholder="5000" value={form.sipAmount} onChange={(e) => setForm((f) => ({ ...f, sipAmount: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <Label>SIP Date</Label>
                  <Input type="number" min="1" max="28" placeholder="1-28" value={form.sipDate} onChange={(e) => setForm((f) => ({ ...f, sipDate: e.target.value }))} />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <Label>Notes (optional)</Label>
              <Input placeholder="e.g. Long term hold" value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} />
            </div>

            <div className="flex gap-3 pt-2">
              <Button type="button" variant="outline" className="flex-1" onClick={() => setStep('search')}>Back</Button>
              <Button type="submit" className="flex-1" disabled={submitting}>
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Add to Portfolio'}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
