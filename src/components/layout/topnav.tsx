'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useSession, signOut } from 'next-auth/react'
import { Bell, Search, RefreshCw, ChevronDown, LogOut, User, Settings, Menu } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { usePortfolioStore } from '@/store/portfolio'
import { cn } from '@/lib/utils'

interface TopNavProps {
  onMenuClick?: () => void
  title?: string
}

export function TopNav({ onMenuClick, title }: TopNavProps) {
  const { data: session } = useSession()
  const { lastUpdated, isLoading } = usePortfolioStore()
  const [userMenuOpen, setUserMenuOpen] = useState(false)

  return (
    <header className="flex items-center justify-between px-6 py-3.5 bg-slate-950 border-b border-slate-800 sticky top-0 z-40">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon-sm" className="lg:hidden" onClick={onMenuClick}>
          <Menu className="w-5 h-5" />
        </Button>
        {title && <h1 className="text-base font-semibold text-slate-100 hidden sm:block">{title}</h1>}
      </div>

      <div className="flex items-center gap-2">
        {lastUpdated && (
          <span className="hidden md:block text-xs text-slate-500">
            Updated {lastUpdated.toLocaleTimeString()}
          </span>
        )}
        <Link href="/portfolio?search=1">
          <Button variant="ghost" size="icon-sm">
            <Search className="w-4 h-4 text-slate-400" />
          </Button>
        </Link>
        <Link href="/alerts">
          <Button variant="ghost" size="icon-sm">
            <Bell className="w-4 h-4 text-slate-400" />
          </Button>
        </Link>
        <Button
          variant="ghost"
          size="icon-sm"
          disabled={isLoading}
          onClick={() => window.location.reload()}
        >
          <RefreshCw className={cn('w-4 h-4 text-slate-400', isLoading && 'animate-spin')} />
        </Button>

        {/* User menu */}
        <div className="relative">
          <button
            onClick={() => setUserMenuOpen((v) => !v)}
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <div className="w-7 h-7 rounded-full bg-indigo-600 flex items-center justify-center text-xs font-semibold text-white">
              {session?.user?.name?.[0]?.toUpperCase() || 'U'}
            </div>
            <span className="hidden sm:block text-sm text-slate-300 max-w-[120px] truncate">
              {session?.user?.name || session?.user?.email || 'User'}
            </span>
            <ChevronDown className="w-3 h-3 text-slate-500" />
          </button>
          {userMenuOpen && (
            <div className="absolute right-0 top-full mt-1 w-48 rounded-xl bg-slate-900 border border-slate-800 shadow-2xl py-1 z-50">
              <div className="px-3 py-2 border-b border-slate-800">
                <p className="text-xs font-medium text-slate-100 truncate">{session?.user?.name}</p>
                <p className="text-xs text-slate-500 truncate">{session?.user?.email}</p>
              </div>
              <Link href="/settings" className="flex items-center gap-2 px-3 py-2 text-sm text-slate-300 hover:bg-slate-800 hover:text-slate-100 transition-colors" onClick={() => setUserMenuOpen(false)}>
                <Settings className="w-4 h-4" />Profile & Settings
              </Link>
              <button
                onClick={() => { setUserMenuOpen(false); signOut({ callbackUrl: '/' }) }}
                className="flex items-center gap-2 w-full px-3 py-2 text-sm text-red-400 hover:bg-slate-800 transition-colors"
              >
                <LogOut className="w-4 h-4" />Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
