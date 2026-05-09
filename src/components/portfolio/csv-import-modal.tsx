'use client'

import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useQueryClient } from '@tanstack/react-query'
import { Upload, X, CheckCircle, AlertCircle, Loader2, FileText } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/ui/toaster'

interface ParsedHolding {
  symbol: string
  name: string
  quantity: number
  avgBuyPrice: number
  assetType: 'STOCK' | 'MUTUAL_FUND'
  exchange: string
}

interface CSVImportModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

function parseZerodhaEquity(rows: string[][]): ParsedHolding[] {
  // Zerodha: "Instrument","Qty.","Avg. cost","LTP","Invested","Cur. val","P&L","Net chg.","Day chg."
  const header = rows[0].map((h) => h.trim().replace(/"/g, '').toLowerCase())
  const symbolIdx = header.findIndex((h) => h.includes('instrument') || h === 'symbol')
  const qtyIdx = header.findIndex((h) => h.startsWith('qty') || h === 'quantity')
  const avgIdx = header.findIndex((h) => h.includes('avg'))

  if (symbolIdx === -1 || qtyIdx === -1 || avgIdx === -1) return []

  return rows.slice(1).filter((r) => r.length > 2 && r[symbolIdx]?.trim().replace(/"/g, '')).map((r) => {
    const clean = (s: string) => s?.trim().replace(/"/g, '') ?? ''
    const symbol = clean(r[symbolIdx]).toUpperCase()
    const qty = parseFloat(clean(r[qtyIdx]).replace(/,/g, '')) || 0
    const avg = parseFloat(clean(r[avgIdx]).replace(/[₹,]/g, '')) || 0
    return { symbol, name: symbol, quantity: qty, avgBuyPrice: avg, assetType: 'STOCK' as const, exchange: 'NSE' }
  }).filter((h) => h.symbol && h.quantity > 0 && h.avgBuyPrice > 0)
}

function parseCoinMF(rows: string[][]): ParsedHolding[] {
  // Coin format: Fund,Category,Type,Avg_NAV,Curr_NAV,Invested,Current,PnL,...
  // Also handles: Fund Name,Folio No.,Units,Avg. Cost (₹),...
  const header = rows[0].map((h) => h.trim().replace(/"/g, '').toLowerCase())

  const nameIdx = header.findIndex((h) => h === 'fund' || h.includes('fund name') || h.includes('scheme'))
  const avgNavIdx = header.findIndex((h) => h === 'avg_nav' || h.includes('avg. cost') || h.includes('avg cost') || (h.includes('avg') && h.includes('nav')))
  const unitsIdx = header.findIndex((h) => h === 'units' || h.includes('unit'))
  const investedIdx = header.findIndex((h) => h === 'invested' || h.includes('invested value'))

  if (nameIdx === -1) return []

  return rows.slice(1).filter((r) => r.length > 2 && r[nameIdx]?.trim()).map((r) => {
    const clean = (s: string) => s?.trim().replace(/"/g, '') ?? ''
    const name = clean(r[nameIdx])
    const symbol = name
      .replace(/[^a-zA-Z0-9 ]/g, '')
      .split(' ')
      .filter((w) => w.length > 1)
      .slice(0, 4)
      .map((w) => w.slice(0, 3).toUpperCase())
      .join('')

    const avgNav = avgNavIdx !== -1 ? parseFloat(clean(r[avgNavIdx]).replace(/[₹,]/g, '')) || 0 : 0
    // Units either from explicit column, or derived from Invested / Avg_NAV
    let units = unitsIdx !== -1 ? parseFloat(clean(r[unitsIdx]).replace(/,/g, '')) || 0 : 0
    if (units === 0 && investedIdx !== -1 && avgNav > 0) {
      const invested = parseFloat(clean(r[investedIdx]).replace(/[₹,]/g, '')) || 0
      units = invested / avgNav
    }

    return { symbol, name, quantity: parseFloat(units.toFixed(4)), avgBuyPrice: avgNav, assetType: 'MUTUAL_FUND' as const, exchange: 'AMFI' }
  }).filter((h) => h.name && h.quantity > 0 && h.avgBuyPrice > 0)
}

function parseCSV(text: string): string[][] {
  const lines = text.trim().split('\n')
  return lines.map((line) => {
    const result: string[] = []
    let current = ''
    let inQuotes = false
    for (const ch of line) {
      if (ch === '"') { inQuotes = !inQuotes }
      else if (ch === ',' && !inQuotes) { result.push(current); current = '' }
      else { current += ch }
    }
    result.push(current)
    return result
  })
}

function detectFormat(rows: string[][]): 'zerodha-equity' | 'coin-mf' | 'unknown' {
  if (!rows[0]) return 'unknown'
  const header = rows[0].join(',').toLowerCase()
  if (header.includes('instrument')) return 'zerodha-equity'
  if (header.includes('fund name') || header.includes('scheme') || header.includes('folio')) return 'coin-mf'
  if (header.includes('avg_nav') || header.includes('curr_nav')) return 'coin-mf'
  if (header.startsWith('fund,') || header.includes(',avg_nav,')) return 'coin-mf'
  if (header.includes('unit') && header.includes('nav')) return 'coin-mf'
  return 'unknown'
}

export function CSVImportModal({ open, onOpenChange }: CSVImportModalProps) {
  const [parsed, setParsed] = useState<ParsedHolding[]>([])
  const [format, setFormat] = useState<string>('')
  const [importing, setImporting] = useState(false)
  const [resolving, setResolving] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const qc = useQueryClient()

  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])

  if (!open || !mounted) return null

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setError('')
    setDone(false)
    const reader = new FileReader()
    reader.onload = async (ev) => {
      const text = ev.target?.result as string
      const rows = parseCSV(text)
      const fmt = detectFormat(rows)
      if (fmt === 'unknown') {
        setError('Could not detect CSV format. Supported: Zerodha Holdings, Coin MF.')
        setParsed([])
        return
      }
      const holdings = fmt === 'zerodha-equity' ? parseZerodhaEquity(rows) : parseCoinMF(rows)
      if (holdings.length === 0) {
        setError('No valid holdings found in this file.')
        return
      }
      const fmtLabel = fmt === 'zerodha-equity' ? 'Zerodha Equity' : 'Coin Mutual Funds'
      setFormat(fmtLabel)
      if (fmt === 'coin-mf') {
        setResolving(true)
        const resolved = await Promise.all(holdings.map(async (h) => {
          try {
            const res = await fetch(`https://api.mfapi.in/mf/search?q=${encodeURIComponent(h.name)}`)
            const results = await res.json()
            // Try each result until we find one whose NAV is within 30% of our avg buy price
            for (const r of (results || []).slice(0, 5)) {
              const navRes = await fetch(`https://api.mfapi.in/mf/${r.schemeCode}`)
              const navData = await navRes.json()
              const nav = parseFloat(navData?.data?.[0]?.nav || '0')
              // Allow up to 10x NAV difference — covers funds that have grown significantly since purchase
              if (nav > 0 && nav / h.avgBuyPrice < 10 && h.avgBuyPrice / nav < 10) {
                return { ...h, symbol: String(r.schemeCode) }
              }
            }
          } catch { /* keep original */ }
          return h
        }))
        setResolving(false)
        setParsed(resolved)
      } else {
        setParsed(holdings)
      }
    }
    reader.readAsText(file)
  }

  const handleImport = async () => {
    setImporting(true)
    let success = 0
    for (const h of parsed) {
      try {
        const res = await fetch('/api/holdings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...h, syncMode: true }),
        })
        if (res.ok) success++
      } catch { /* skip */ }
    }
    setImporting(false)
    setDone(true)
    qc.invalidateQueries({ queryKey: ['portfolio'] })
    toast({ title: 'Import complete', description: `${success} of ${parsed.length} holdings imported.`, variant: 'success' })
  }

  const reset = () => {
    setParsed([])
    setFormat('')
    setDone(false)
    setError('')
    if (fileRef.current) fileRef.current.value = ''
  }

  return createPortal(<div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }} onClick={() => { reset(); onOpenChange(false) }} />
      <div style={{ position: 'relative', width: '100%', maxWidth: '672px', maxHeight: '80vh', display: 'flex', flexDirection: 'column' }} className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-800">
          <div>
            <h2 className="text-lg font-semibold text-slate-100">Import from CSV</h2>
            <p className="text-xs text-slate-500 mt-0.5">Supports Zerodha Holdings & Coin Mutual Fund exports</p>
          </div>
          <button onClick={() => { reset(); onOpenChange(false) }} className="text-slate-400 hover:text-slate-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {/* How to export */}
          <div className="text-xs text-slate-500 bg-slate-800/50 rounded-xl p-4 space-y-1">
            <p className="font-medium text-slate-400 mb-2">How to export your CSV:</p>
            <p><span className="text-indigo-400">Zerodha Stocks:</span> Kite → Portfolio → Holdings → Download</p>
            <p><span className="text-indigo-400">Coin MF:</span> Coin app → Portfolio → Export/Download</p>
          </div>

          {resolving && (
            <div className="flex items-center gap-3 text-sm text-slate-400 bg-slate-800/50 rounded-xl p-4">
              <Loader2 className="w-4 h-4 animate-spin text-indigo-400 flex-shrink-0" />
              Looking up AMFI scheme codes for your funds...
            </div>
          )}

          {/* Upload area */}
          {!parsed.length && !done && !resolving && (
            <label className="flex flex-col items-center justify-center gap-3 border-2 border-dashed border-slate-700 rounded-xl p-10 cursor-pointer hover:border-indigo-500 transition-colors">
              <FileText className="w-10 h-10 text-slate-600" />
              <div className="text-center">
                <p className="text-sm font-medium text-slate-300">Click to select CSV file</p>
                <p className="text-xs text-slate-600 mt-1">.csv files only</p>
              </div>
              <input ref={fileRef} type="file" accept=".csv" className="hidden" onChange={handleFile} />
            </label>
          )}

          {error && (
            <div className="flex items-center gap-2 text-red-400 text-sm bg-red-400/10 rounded-lg p-3">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {error}
            </div>
          )}

          {/* Preview */}
          {parsed.length > 0 && !done && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-300">
                  {parsed.length} holdings detected <span className="text-slate-500">({format})</span>
                </p>
                <button onClick={reset} className="text-xs text-slate-500 hover:text-slate-300">Clear</button>
              </div>
              <div className="rounded-xl border border-slate-800 overflow-hidden">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-slate-800/50">
                      <th className="text-left p-2.5 text-slate-400 font-medium">Name / Symbol</th>
                      <th className="text-right p-2.5 text-slate-400 font-medium">Qty / Units</th>
                      <th className="text-right p-2.5 text-slate-400 font-medium">Avg Price</th>
                      <th className="text-left p-2.5 text-slate-400 font-medium">Type</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parsed.slice(0, 15).map((h, i) => (
                      <tr key={i} className="border-t border-slate-800/50">
                        <td className="p-2.5">
                          <p className="text-slate-200 font-medium truncate max-w-[200px]">{h.name}</p>
                          {h.name !== h.symbol && <p className="text-slate-500">{h.symbol}</p>}
                        </td>
                        <td className="p-2.5 text-right text-slate-300 font-mono">{h.quantity}</td>
                        <td className="p-2.5 text-right text-slate-300 font-mono">₹{h.avgBuyPrice.toFixed(2)}</td>
                        <td className="p-2.5 text-slate-500">{h.assetType === 'MUTUAL_FUND' ? 'MF' : 'Stock'}</td>
                      </tr>
                    ))}
                    {parsed.length > 15 && (
                      <tr className="border-t border-slate-800/50">
                        <td colSpan={4} className="p-2.5 text-center text-slate-500">+{parsed.length - 15} more</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {done && (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <CheckCircle className="w-12 h-12 text-emerald-400" />
              <p className="text-slate-200 font-medium">Import successful!</p>
              <p className="text-sm text-slate-500">Your portfolio has been updated.</p>
            </div>
          )}
        </div>

        {/* Footer */}
        {parsed.length > 0 && !done && (
          <div className="p-6 border-t border-slate-800 flex gap-3 justify-end">
            <Button variant="outline" onClick={reset} disabled={importing}>Cancel</Button>
            <Button onClick={handleImport} disabled={importing} className="gap-2">
              {importing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              {importing ? 'Importing...' : `Import ${parsed.length} Holdings`}
            </Button>
          </div>
        )}

        {done && (
          <div className="p-6 border-t border-slate-800 flex justify-end">
            <Button onClick={() => { reset(); onOpenChange(false) }}>Done</Button>
          </div>
        )}
      </div>
  </div>, document.body)
}
