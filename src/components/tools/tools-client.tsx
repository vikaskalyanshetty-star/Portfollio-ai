'use client'

import { useState } from 'react'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { formatCurrency, calcCAGR } from '@/lib/utils'

// SIP Calculator
function SIPCalculator() {
  const [monthly, setMonthly] = useState('5000')
  const [rate, setRate] = useState('12')
  const [years, setYears] = useState('10')

  const m = parseFloat(monthly) || 0
  const r = parseFloat(rate) / 100 / 12
  const n = parseFloat(years) * 12
  const futureValue = r > 0 ? m * (((1 + r) ** n - 1) / r) * (1 + r) : m * n
  const invested = m * n
  const gains = futureValue - invested

  const chartData = Array.from({ length: parseInt(years) || 1 }, (_, i) => {
    const months = (i + 1) * 12
    const fv = r > 0 ? m * (((1 + r) ** months - 1) / r) * (1 + r) : m * months
    return { year: `Y${i + 1}`, invested: m * months, value: Math.round(fv) }
  })

  return (
    <div className="space-y-5">
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <Label>Monthly SIP (₹)</Label>
          <Input type="number" value={monthly} onChange={(e) => setMonthly(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>Expected Return (%/year)</Label>
          <Input type="number" step="0.1" value={rate} onChange={(e) => setRate(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>Time Period (years)</Label>
          <Input type="number" min="1" max="40" value={years} onChange={(e) => setYears(e.target.value)} />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Total Invested', value: formatCurrency(invested), color: 'text-slate-100' },
          { label: 'Est. Returns', value: formatCurrency(gains), color: 'text-emerald-400' },
          { label: 'Future Value', value: formatCurrency(futureValue), color: 'text-indigo-400' },
        ].map(({ label, value, color }) => (
          <div key={label} className="p-4 rounded-xl bg-slate-800/50 text-center">
            <p className="text-xs text-slate-500 mb-1">{label}</p>
            <p className={`text-lg font-bold font-mono ${color}`}>{value}</p>
          </div>
        ))}
      </div>

      <ResponsiveContainer width="100%" height={200}>
        <AreaChart data={chartData}>
          <defs>
            <linearGradient id="sipValue" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
          <XAxis dataKey="year" tick={{ fill: '#64748b', fontSize: 11 }} tickLine={false} axisLine={false} />
          <YAxis tick={{ fill: '#64748b', fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}K`} />
          <Tooltip formatter={(v, name) => [formatCurrency(Number(v)), name === 'value' ? 'Portfolio Value' : 'Invested']} contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '12px', fontSize: '12px' }} />
          <Area type="monotone" dataKey="invested" stroke="#94a3b8" strokeWidth={1.5} fill="none" />
          <Area type="monotone" dataKey="value" stroke="#6366f1" strokeWidth={2} fill="url(#sipValue)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

// Monte Carlo Simulation
function MonteCarloSim() {
  const [principal, setPrincipal] = useState('500000')
  const [avgReturn, setAvgReturn] = useState('12')
  const [volatility, setVolatility] = useState('15')
  const [yearsH, setYearsH] = useState('10')
  const [result, setResult] = useState<{ p10: number; p50: number; p90: number; paths: number[][] } | null>(null)

  const simulate = () => {
    const P = parseFloat(principal)
    const mu = parseFloat(avgReturn) / 100
    const sigma = parseFloat(volatility) / 100
    const T = parseInt(yearsH)
    const N = 500 // simulations
    const paths: number[][] = []
    const finals: number[] = []

    for (let i = 0; i < N; i++) {
      let value = P
      const path = [P]
      for (let t = 0; t < T; t++) {
        const z = normalRandom()
        const ret = mu + sigma * z
        value = value * (1 + ret)
        path.push(Math.max(0, value))
      }
      paths.push(path)
      finals.push(value)
    }

    finals.sort((a, b) => a - b)
    setResult({
      p10: finals[Math.floor(N * 0.1)],
      p50: finals[Math.floor(N * 0.5)],
      p90: finals[Math.floor(N * 0.9)],
      paths: paths.slice(0, 30), // show 30 sample paths
    })
  }

  const chartData = result
    ? Array.from({ length: parseInt(yearsH) + 1 }, (_, yr) => ({
        year: `Y${yr}`,
        p10: Math.round(result.paths.sort((a, b) => a[yr] - b[yr])[3]?.[yr] || 0),
        p50: Math.round(result.paths.sort((a, b) => a[yr] - b[yr])[15]?.[yr] || 0),
        p90: Math.round(result.paths.sort((a, b) => a[yr] - b[yr])[26]?.[yr] || 0),
      }))
    : []

  return (
    <div className="space-y-5">
      <p className="text-xs text-slate-500">Simulate thousands of random market scenarios to understand the range of outcomes for your portfolio.</p>
      <div className="grid sm:grid-cols-4 gap-4">
        {[
          { label: 'Initial Investment (₹)', value: principal, set: setPrincipal },
          { label: 'Avg Annual Return (%)', value: avgReturn, set: setAvgReturn },
          { label: 'Volatility (%)', value: volatility, set: setVolatility },
          { label: 'Time Horizon (years)', value: yearsH, set: setYearsH },
        ].map(({ label, value, set }) => (
          <div key={label} className="space-y-1.5">
            <Label className="text-xs">{label}</Label>
            <Input type="number" value={value} onChange={(e) => set(e.target.value)} />
          </div>
        ))}
      </div>
      <Button onClick={simulate} className="w-full sm:w-auto">Run Simulation (500 paths)</Button>

      {result && (
        <>
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Bear Case (10th %ile)', value: result.p10, color: 'text-red-400' },
              { label: 'Base Case (50th %ile)', value: result.p50, color: 'text-slate-100' },
              { label: 'Bull Case (90th %ile)', value: result.p90, color: 'text-emerald-400' },
            ].map(({ label, value, color }) => (
              <div key={label} className="p-4 rounded-xl bg-slate-800/50 text-center">
                <p className="text-xs text-slate-500 mb-1">{label}</p>
                <p className={`text-base font-bold font-mono ${color}`}>{formatCurrency(value)}</p>
                <p className="text-xs text-slate-600">{calcCAGR(parseFloat(principal), value, parseInt(yearsH)).toFixed(1)}% CAGR</p>
              </div>
            ))}
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="mcBull" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis dataKey="year" tick={{ fill: '#64748b', fontSize: 11 }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={(v) => `₹${(v / 100000).toFixed(0)}L`} />
              <Tooltip formatter={(v) => [formatCurrency(Number(v)), '']} contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '12px', fontSize: '12px' }} />
              <Area type="monotone" dataKey="p90" stroke="#10b981" strokeWidth={2} fill="url(#mcBull)" strokeDasharray="4 4" name="Bull (90%ile)" />
              <Area type="monotone" dataKey="p50" stroke="#6366f1" strokeWidth={2} fill="none" name="Base (50%ile)" />
              <Area type="monotone" dataKey="p10" stroke="#ef4444" strokeWidth={2} fill="none" strokeDasharray="4 4" name="Bear (10%ile)" />
            </AreaChart>
          </ResponsiveContainer>
        </>
      )}
    </div>
  )
}

function normalRandom(): number {
  // Box-Muller transform
  const u1 = Math.random(), u2 = Math.random()
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2)
}

// Tax Estimator
function TaxEstimator() {
  const [stcg, setStcg] = useState('50000')
  const [ltcg, setLtcg] = useState('150000')
  const [income, setIncome] = useState('800000')

  const stcgTax = parseFloat(stcg) * 0.20 // 20% STCG on equity (FY2025+)
  const ltcgExempt = 125000 // ₹1.25L exempt
  const ltcgTaxable = Math.max(0, parseFloat(ltcg) - ltcgExempt)
  const ltcgTax = ltcgTaxable * 0.125 // 12.5% LTCG on equity

  return (
    <div className="space-y-5">
      <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300">
        ⚠️ Approximate estimates only. Based on FY2025 Indian tax rules. Consult a tax advisor for accurate filing.
      </div>
      <div className="grid sm:grid-cols-3 gap-4">
        {[
          { label: 'STCG from Equities (₹)', value: stcg, set: setStcg, desc: 'Held < 1 year' },
          { label: 'LTCG from Equities (₹)', value: ltcg, set: setLtcg, desc: 'Held > 1 year' },
          { label: 'Other Income (₹)', value: income, set: setIncome, desc: 'Salary + other' },
        ].map(({ label, value, set, desc }) => (
          <div key={label} className="space-y-1.5">
            <Label>{label}</Label>
            <Input type="number" value={value} onChange={(e) => set(e.target.value)} />
            <p className="text-xs text-slate-600">{desc}</p>
          </div>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <Card className="bg-slate-800/50 border-0">
          <CardContent className="p-4 space-y-3">
            <h3 className="text-sm font-semibold text-slate-100">Tax Breakdown</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-slate-400">STCG Tax @20%</span><span className="font-mono text-red-400">{formatCurrency(stcgTax)}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">LTCG Exempt</span><span className="font-mono text-emerald-400">₹1,25,000</span></div>
              <div className="flex justify-between"><span className="text-slate-400">LTCG Tax @12.5%</span><span className="font-mono text-red-400">{formatCurrency(ltcgTax)}</span></div>
              <div className="border-t border-slate-700 pt-2 flex justify-between font-semibold"><span className="text-slate-300">Total Capital Gains Tax</span><span className="font-mono text-red-400">{formatCurrency(stcgTax + ltcgTax)}</span></div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-800/50 border-0">
          <CardContent className="p-4 space-y-3">
            <h3 className="text-sm font-semibold text-slate-100">Tax Saving Tips</h3>
            <ul className="space-y-2 text-xs text-slate-400">
              <li className="flex gap-2"><span className="text-emerald-400">✓</span>Harvest losses to offset gains before March 31</li>
              <li className="flex gap-2"><span className="text-emerald-400">✓</span>Hold equity &gt;1 year to pay 12.5% instead of 20%</li>
              <li className="flex gap-2"><span className="text-emerald-400">✓</span>ELSS funds give 80C deduction up to ₹1.5L</li>
              <li className="flex gap-2"><span className="text-emerald-400">✓</span>LTCG under ₹1.25L is fully exempt each year</li>
              <li className="flex gap-2"><span className="text-emerald-400">✓</span>NPS gives additional ₹50K deduction under 80CCD(1B)</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

// Retirement Estimator
function RetirementEstimator() {
  const [current, setCurrent] = useState('500000')
  const [monthly, setMonthly] = useState('20000')
  const [retireAge, setRetireAge] = useState('60')
  const [currentAge, setCurrentAge] = useState('30')
  const [returns, setReturns] = useState('12')
  const [inflation, setInflation] = useState('6')
  const [monthlyExpense, setMonthlyExpense] = useState('50000')

  const years = Math.max(1, parseInt(retireAge) - parseInt(currentAge))
  const r = parseFloat(returns) / 100 / 12
  const n = years * 12
  const P = parseFloat(current) * Math.pow(1 + parseFloat(returns) / 100, years)
  const sipCorpus = r > 0 ? parseFloat(monthly) * (((1 + r) ** n - 1) / r) * (1 + r) : parseFloat(monthly) * n
  const totalCorpus = P + sipCorpus

  const inflatedExpense = parseFloat(monthlyExpense) * Math.pow(1 + parseFloat(inflation) / 100, years)
  const requiredCorpus = inflatedExpense * 12 * 25 // 4% rule

  const shortfall = requiredCorpus - totalCorpus
  const isOnTrack = shortfall <= 0

  return (
    <div className="space-y-5">
      <div className="grid sm:grid-cols-3 gap-4">
        {[
          { label: 'Current Age', value: currentAge, set: setCurrentAge },
          { label: 'Retirement Age', value: retireAge, set: setRetireAge },
          { label: 'Current Savings (₹)', value: current, set: setCurrent },
          { label: 'Monthly Investment (₹)', value: monthly, set: setMonthly },
          { label: 'Expected Returns (%)', value: returns, set: setReturns },
          { label: 'Monthly Expenses at Retirement (₹)', value: monthlyExpense, set: setMonthlyExpense },
        ].map(({ label, value, set }) => (
          <div key={label} className="space-y-1.5">
            <Label className="text-xs">{label}</Label>
            <Input type="number" value={value} onChange={(e) => set(e.target.value)} />
          </div>
        ))}
      </div>

      <div className={`p-4 rounded-xl border ${isOnTrack ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-red-500/10 border-red-500/30'}`}>
        <div className="flex items-center gap-3 mb-3">
          <span className="text-2xl">{isOnTrack ? '🎯' : '⚠️'}</span>
          <div>
            <p className={`font-bold text-lg ${isOnTrack ? 'text-emerald-400' : 'text-red-400'}`}>
              {isOnTrack ? 'On Track!' : 'Shortfall Detected'}
            </p>
            <p className="text-xs text-slate-400">Projected at age {retireAge}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
          <div><p className="text-xs text-slate-500">Projected Corpus</p><p className="font-bold font-mono text-slate-100">{formatCurrency(totalCorpus)}</p></div>
          <div><p className="text-xs text-slate-500">Required Corpus</p><p className="font-bold font-mono text-slate-100">{formatCurrency(requiredCorpus)}</p></div>
          <div><p className="text-xs text-slate-500">Inflation-adj Expense/mo</p><p className="font-bold font-mono text-slate-100">{formatCurrency(inflatedExpense)}</p></div>
          <div><p className="text-xs text-slate-500">{isOnTrack ? 'Surplus' : 'Shortfall'}</p><p className={`font-bold font-mono ${isOnTrack ? 'text-emerald-400' : 'text-red-400'}`}>{formatCurrency(Math.abs(shortfall))}</p></div>
        </div>
      </div>
    </div>
  )
}

export function ToolsClient() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-100">Financial Tools</h1>
        <p className="text-sm text-slate-500 mt-1">Calculators and simulations for smarter decisions</p>
      </div>

      <Tabs defaultValue="sip">
        <TabsList className="flex-wrap h-auto gap-1">
          <TabsTrigger value="sip">SIP Calculator</TabsTrigger>
          <TabsTrigger value="montecarlo">Monte Carlo</TabsTrigger>
          <TabsTrigger value="tax">Tax Estimator</TabsTrigger>
          <TabsTrigger value="retirement">Retirement</TabsTrigger>
        </TabsList>
        <TabsContent value="sip">
          <Card><CardHeader><CardTitle>SIP Return Calculator</CardTitle></CardHeader><CardContent><SIPCalculator /></CardContent></Card>
        </TabsContent>
        <TabsContent value="montecarlo">
          <Card><CardHeader><CardTitle>Monte Carlo Portfolio Simulation</CardTitle></CardHeader><CardContent><MonteCarloSim /></CardContent></Card>
        </TabsContent>
        <TabsContent value="tax">
          <Card><CardHeader><CardTitle>Capital Gains Tax Estimator</CardTitle></CardHeader><CardContent><TaxEstimator /></CardContent></Card>
        </TabsContent>
        <TabsContent value="retirement">
          <Card><CardHeader><CardTitle>Retirement Corpus Estimator</CardTitle></CardHeader><CardContent><RetirementEstimator /></CardContent></Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
