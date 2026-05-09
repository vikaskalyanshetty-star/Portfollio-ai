import Link from 'next/link'
import { TrendingUp, BarChart2, Lightbulb, Shield, Zap, ArrowRight, CheckCircle, Star } from 'lucide-react'
import { Button } from '@/components/ui/button'

const features = [
  {
    icon: BarChart2,
    title: 'Live Market Intelligence',
    description: 'Real-time prices from NSE, BSE, and AMFI. Historical charts, volume analysis, and sector heatmaps.',
    color: 'text-blue-400',
    bg: 'bg-blue-500/10',
  },
  {
    icon: Lightbulb,
    title: 'AI Investment Advisor',
    description: 'GPT-4 powered analysis for every holding. Get Buy/Sell/Hold recommendations with reasoning and confidence scores.',
    color: 'text-indigo-400',
    bg: 'bg-indigo-500/10',
  },
  {
    icon: TrendingUp,
    title: 'Technical Analysis',
    description: 'RSI, MACD, Bollinger Bands, moving averages, trend detection, support/resistance levels computed automatically.',
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
  },
  {
    icon: Shield,
    title: 'Fundamental Analysis',
    description: 'P/E, P/B, ROE, ROCE, debt ratios, intrinsic value estimation, valuation status for every stock.',
    color: 'text-amber-400',
    bg: 'bg-amber-500/10',
  },
  {
    icon: Zap,
    title: 'Smart Alerts',
    description: 'Price alerts, RSI triggers, stop-loss warnings, SIP reminders, and earnings notifications.',
    color: 'text-cyan-400',
    bg: 'bg-cyan-500/10',
  },
  {
    icon: CheckCircle,
    title: 'Portfolio Health Score',
    description: 'Diversification analysis, sector concentration warnings, Monte Carlo simulations, goal tracking.',
    color: 'text-purple-400',
    bg: 'bg-purple-500/10',
  },
]

const stats = [
  { value: 'NSE + BSE', label: 'Indian Exchanges' },
  { value: '5000+', label: 'Stocks Covered' },
  { value: 'Real-time', label: 'Market Data' },
  { value: 'AI-powered', label: 'Smart Analysis' },
]

const testimonials = [
  { name: 'Priya S.', role: 'Software Engineer', text: 'Finally an app that actually explains WHY to buy or sell, not just what. The AI analysis is incredibly insightful.' },
  { name: 'Rahul M.', role: 'Finance Professional', text: 'The technical + fundamental combination is exactly what I needed. Beautiful UI too — feels like a professional Bloomberg terminal.' },
  { name: 'Anita K.', role: 'Retail Investor', text: 'I was overwhelmed before. Now I understand my portfolio clearly. The risk score helped me diversify better.' },
]

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Nav */}
      <nav className="sticky top-0 z-50 bg-slate-950/80 backdrop-blur-xl border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-indigo-600 shadow-lg shadow-indigo-500/30">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-bold">Portfolio<span className="text-indigo-400">AI</span></span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/signin">
              <Button variant="ghost" size="sm">Sign In</Button>
            </Link>
            <Link href="/signin">
              <Button size="sm">Get Started Free</Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden pt-20 pb-32 px-6">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-950/30 via-transparent to-cyan-950/20 pointer-events-none" />
        <div className="absolute top-40 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-4xl mx-auto text-center relative">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-medium mb-8">
            <Zap className="w-3.5 h-3.5" />
            Powered by GPT-4 + Live Market Data
          </div>
          <h1 className="text-5xl sm:text-6xl font-bold leading-tight mb-6">
            Your Portfolio,{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-cyan-400">
              Supercharged
            </span>
            {' '}with AI
          </h1>
          <p className="text-xl text-slate-400 max-w-2xl mx-auto mb-10 leading-relaxed">
            Track Indian stocks and mutual funds, get AI-powered Buy/Hold/Sell analysis,
            and understand your portfolio like a professional fund manager.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/signin">
              <Button size="lg" className="gap-2 shadow-lg shadow-indigo-500/25 px-8">
                Start Tracking Free <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <Link href="/dashboard">
              <Button size="lg" variant="outline" className="px-8">
                View Demo Dashboard
              </Button>
            </Link>
          </div>
          <p className="mt-4 text-xs text-slate-600">No credit card required. Demo mode available instantly.</p>
        </div>

        {/* Stats */}
        <div className="max-w-3xl mx-auto mt-20 grid grid-cols-2 sm:grid-cols-4 gap-6">
          {stats.map(({ value, label }) => (
            <div key={label} className="text-center p-4 rounded-xl bg-slate-900 border border-slate-800">
              <p className="text-xl font-bold text-indigo-400 mb-1">{value}</p>
              <p className="text-xs text-slate-500">{label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-6 bg-slate-900/50">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-4">Everything You Need to Invest Smarter</h2>
            <p className="text-slate-400 max-w-xl mx-auto">A professional-grade platform combining the best of Zerodha, Tickertape, and TradingView — built for Indian retail investors.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map(({ icon: Icon, title, description, color, bg }) => (
              <div key={title} className="p-6 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-colors group">
                <div className={`inline-flex items-center justify-center w-11 h-11 rounded-xl ${bg} mb-5`}>
                  <Icon className={`w-5 h-5 ${color}`} />
                </div>
                <h3 className="text-base font-semibold text-slate-100 mb-2 group-hover:text-white transition-colors">{title}</h3>
                <p className="text-sm text-slate-500 leading-relaxed">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">Trusted by Smart Investors</h2>
          </div>
          <div className="grid sm:grid-cols-3 gap-6">
            {testimonials.map(({ name, role, text }) => (
              <div key={name} className="p-6 rounded-2xl bg-slate-900 border border-slate-800">
                <div className="flex mb-3">
                  {[...Array(5)].map((_, i) => <Star key={i} className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />)}
                </div>
                <p className="text-sm text-slate-400 leading-relaxed mb-4">&ldquo;{text}&rdquo;</p>
                <div>
                  <p className="text-sm font-semibold text-slate-100">{name}</p>
                  <p className="text-xs text-slate-500">{role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-6">
        <div className="max-w-2xl mx-auto text-center">
          <div className="p-10 rounded-3xl bg-gradient-to-br from-indigo-900/40 to-slate-900 border border-indigo-800/40">
            <h2 className="text-3xl font-bold mb-4">Ready to Take Control?</h2>
            <p className="text-slate-400 mb-8">Join investors who track their portfolio with AI-powered intelligence. Start free, no credit card needed.</p>
            <Link href="/signin">
              <Button size="lg" className="px-10 shadow-xl shadow-indigo-500/25">
                Get Started — It&apos;s Free
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800 py-10 px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-white" />
            </div>
            <span className="text-sm font-semibold">Portfolio<span className="text-indigo-400">AI</span></span>
          </div>
          <p className="text-xs text-slate-600 text-center">
            ⚠️ For educational purposes only. Not SEBI-registered financial advice. Past performance does not guarantee future returns.
          </p>
        </div>
      </footer>
    </div>
  )
}
