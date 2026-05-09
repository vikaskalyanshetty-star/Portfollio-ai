'use client'

import { useSession, signOut } from 'next-auth/react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { LogOut, User, Shield, Bell, Database, ExternalLink } from 'lucide-react'

export function SettingsClient() {
  const { data: session } = useSession()

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-100">Settings</h1>
        <p className="text-sm text-slate-500 mt-1">Manage your account and preferences</p>
      </div>

      {/* Profile */}
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><User className="w-4 h-4" />Profile</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-indigo-600 flex items-center justify-center text-xl font-bold text-white">
              {session?.user?.name?.[0]?.toUpperCase() || 'U'}
            </div>
            <div>
              <p className="font-semibold text-slate-100">{session?.user?.name || 'User'}</p>
              <p className="text-sm text-slate-500">{session?.user?.email}</p>
              <Badge variant="default" className="mt-1">Free Plan</Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* API Keys */}
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><Database className="w-4 h-4" />Data Sources</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {[
            { name: 'Yahoo Finance', status: 'active', desc: 'Live prices, historical data' },
            { name: 'MFAPI.in', status: 'active', desc: 'Indian mutual fund NAVs' },
            { name: 'Alpha Vantage', status: process.env.NEXT_PUBLIC_APP_URL ? 'configured' : 'needs-key', desc: 'Fundamental data' },
            { name: 'OpenAI GPT-4o-mini', status: 'configured', desc: 'AI-powered analysis' },
          ].map(({ name, status, desc }) => (
            <div key={name} className="flex items-center justify-between p-3 rounded-lg bg-slate-800/50">
              <div>
                <p className="text-sm font-medium text-slate-100">{name}</p>
                <p className="text-xs text-slate-500">{desc}</p>
              </div>
              <Badge variant={status === 'active' ? 'success' : status === 'configured' ? 'default' : 'warning'}>
                {status === 'active' ? 'Active' : status === 'configured' ? 'Configured' : 'Needs Key'}
              </Badge>
            </div>
          ))}
          <p className="text-xs text-slate-600 pt-2">Configure API keys in your .env file. See deployment docs for setup.</p>
        </CardContent>
      </Card>

      {/* Disclaimer */}
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><Shield className="w-4 h-4" />Important Disclaimer</CardTitle></CardHeader>
        <CardContent>
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300 leading-relaxed space-y-2">
            <p><strong>PortfolioAI provides educational insights only.</strong></p>
            <p>• All analysis and recommendations are for informational purposes only</p>
            <p>• We are not a SEBI-registered investment advisor</p>
            <p>• Past performance does not guarantee future returns</p>
            <p>• Always consult a qualified financial advisor before investing</p>
            <p>• Investment in securities market is subject to market risk</p>
          </div>
        </CardContent>
      </Card>

      {/* Sign out */}
      <Card>
        <CardContent className="pt-5">
          <Button variant="destructive" className="gap-2" onClick={() => signOut({ callbackUrl: '/' })}>
            <LogOut className="w-4 h-4" />Sign Out
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
