'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, Briefcase, TrendingUp, Lightbulb, Bell, Settings,
  Calculator, Target, ChevronRight, Zap, BarChart2
} from 'lucide-react'
import { cn } from '@/lib/utils'

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/portfolio', label: 'Portfolio', icon: Briefcase },
  { href: '/insights', label: 'AI Insights', icon: Lightbulb },
  { href: '/market', label: 'Market', icon: BarChart2 },
  { href: '/alerts', label: 'Alerts', icon: Bell },
  { href: '/tools', label: 'Tools', icon: Calculator },
  { href: '/goals', label: 'Goals', icon: Target },
  { href: '/settings', label: 'Settings', icon: Settings },
]

export function Sidebar({ className }: { className?: string }) {
  const pathname = usePathname()

  return (
    <aside className={cn('flex flex-col h-full w-64 bg-slate-950 border-r border-slate-800', className)}>
      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-slate-800">
        <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-indigo-600 shadow-lg shadow-indigo-500/30">
          <TrendingUp className="w-5 h-5 text-white" />
        </div>
        <div>
          <span className="text-base font-bold text-slate-100">Portfolio</span>
          <span className="text-base font-bold text-indigo-400">AI</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + '/')
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all group',
                active
                  ? 'bg-indigo-600/15 text-indigo-400 border border-indigo-500/20'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800'
              )}
            >
              <Icon className={cn('w-4 h-4 flex-shrink-0', active ? 'text-indigo-400' : 'text-slate-500 group-hover:text-slate-300')} />
              {label}
              {active && <ChevronRight className="w-3 h-3 ml-auto text-indigo-400" />}
            </Link>
          )
        })}
      </nav>

      {/* Pro badge */}
      <div className="px-4 py-4 border-t border-slate-800">
        <div className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-indigo-600/10 border border-indigo-500/20">
          <Zap className="w-4 h-4 text-indigo-400 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-indigo-400">AI Analysis Active</p>
            <p className="text-xs text-slate-500 truncate">Real-time insights</p>
          </div>
        </div>
      </div>
    </aside>
  )
}
