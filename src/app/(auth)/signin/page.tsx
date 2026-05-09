import { Metadata } from 'next'
import { SignInForm } from '@/components/auth/signin-form'
import { TrendingUp, Shield, BarChart2, Zap } from 'lucide-react'

export const metadata: Metadata = { title: 'Sign In — PortfolioAI' }

export default function SignInPage() {
  return (
    <div className="min-h-screen bg-slate-950 flex">
      {/* Left — branding */}
      <div className="hidden lg:flex flex-col justify-between w-1/2 p-12 bg-gradient-to-br from-slate-900 via-indigo-950/30 to-slate-900 border-r border-slate-800">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-indigo-600 shadow-lg shadow-indigo-500/30">
            <TrendingUp className="w-6 h-6 text-white" />
          </div>
          <span className="text-xl font-bold text-slate-100">Portfolio<span className="text-indigo-400">AI</span></span>
        </div>

        <div className="space-y-8">
          <div>
            <h1 className="text-4xl font-bold text-slate-100 leading-tight">
              Smart investing starts with<br />
              <span className="text-indigo-400">better insights</span>
            </h1>
            <p className="mt-4 text-slate-400 text-lg leading-relaxed">
              Track your portfolio, analyze every holding with AI, and make data-driven decisions — all in one beautiful platform.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[
              { icon: BarChart2, label: 'Live Market Data', desc: 'NSE, BSE, Mutual Funds' },
              { icon: Zap, label: 'AI Analysis', desc: 'GPT-powered insights' },
              { icon: Shield, label: 'Risk Assessment', desc: 'Portfolio health score' },
              { icon: TrendingUp, label: 'Performance', desc: 'CAGR & returns tracking' },
            ].map(({ icon: Icon, label, desc }) => (
              <div key={label} className="flex items-start gap-3 p-4 rounded-xl bg-slate-800/50 border border-slate-700/50">
                <Icon className="w-5 h-5 text-indigo-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-slate-100">{label}</p>
                  <p className="text-xs text-slate-500">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs text-slate-600">
          For educational purposes only. Not financial advice. ©2025 PortfolioAI
        </p>
      </div>

      {/* Right — form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-3 mb-10 justify-center">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-indigo-600">
              <TrendingUp className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-bold text-slate-100">Portfolio<span className="text-indigo-400">AI</span></span>
          </div>
          <h2 className="text-2xl font-bold text-slate-100 mb-2">Welcome back</h2>
          <p className="text-slate-400 mb-8">Sign in to access your portfolio</p>
          <SignInForm />
          <p className="mt-6 text-center text-xs text-slate-600">
            By signing in, you agree to our Terms of Service. This platform provides educational insights only.
          </p>
        </div>
      </div>
    </div>
  )
}
