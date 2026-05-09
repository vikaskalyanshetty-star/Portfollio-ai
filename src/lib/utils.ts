import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(value: number | null | undefined, currency = 'INR'): string {
  if (value == null || isNaN(value)) return '₹0.00'
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

export function formatNumber(value: number | null | undefined, decimals = 2): string {
  if (value == null || isNaN(value)) return '0'
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value)
}

export function formatPercent(value: number | null | undefined, decimals = 2): string {
  if (value == null || isNaN(value)) return '0.00%'
  return `${value >= 0 ? '+' : ''}${value.toFixed(decimals)}%`
}

export function formatLargeNumber(value: number): string {
  if (value >= 1e12) return `₹${(value / 1e12).toFixed(2)}T`
  if (value >= 1e9) return `₹${(value / 1e9).toFixed(2)}B`
  if (value >= 1e7) return `₹${(value / 1e7).toFixed(2)}Cr`
  if (value >= 1e5) return `₹${(value / 1e5).toFixed(2)}L`
  if (value >= 1e3) return `₹${(value / 1e3).toFixed(2)}K`
  return `₹${value.toFixed(2)}`
}

export function calcCAGR(initialValue: number, finalValue: number, years: number): number {
  if (initialValue <= 0 || years <= 0) return 0
  return (Math.pow(finalValue / initialValue, 1 / years) - 1) * 100
}

export function calcXIRR(cashflows: { date: Date; amount: number }[]): number {
  // Simple approximation for XIRR
  const invested = cashflows.filter((c) => c.amount < 0).reduce((s, c) => s + Math.abs(c.amount), 0)
  const final = cashflows.filter((c) => c.amount > 0).reduce((s, c) => s + c.amount, 0)
  const firstDate = cashflows[0]?.date ?? new Date()
  const lastDate = cashflows[cashflows.length - 1]?.date ?? new Date()
  const years = (lastDate.getTime() - firstDate.getTime()) / (1000 * 60 * 60 * 24 * 365)
  return calcCAGR(invested, final, years)
}

export function getColorForChange(value: number): string {
  if (value > 0) return 'text-emerald-400'
  if (value < 0) return 'text-red-400'
  return 'text-slate-400'
}

export function getBgColorForChange(value: number): string {
  if (value > 0) return 'bg-emerald-500/10 text-emerald-400'
  if (value < 0) return 'bg-red-500/10 text-red-400'
  return 'bg-slate-500/10 text-slate-400'
}

export function getActionColor(action: string): string {
  switch (action) {
    case 'BUY': return 'text-emerald-400 bg-emerald-500/10'
    case 'HOLD': return 'text-blue-400 bg-blue-500/10'
    case 'SELL': return 'text-red-400 bg-red-500/10'
    case 'PARTIAL_PROFIT': return 'text-amber-400 bg-amber-500/10'
    case 'HIGH_RISK': return 'text-orange-400 bg-orange-500/10'
    default: return 'text-slate-400 bg-slate-500/10'
  }
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export function truncate(str: string, n: number): string {
  return str.length > n ? str.slice(0, n - 1) + '…' : str
}
