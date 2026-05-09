import { Metadata } from 'next'
import { SettingsClient } from '@/components/settings/settings-client'

export const metadata: Metadata = { title: 'Settings — PortfolioAI' }

export default function SettingsPage() {
  return <SettingsClient />
}
