import { Metadata } from 'next'
import { DashboardClient } from '@/components/dashboard/dashboard-client'

export const metadata: Metadata = { title: 'Dashboard — PortfolioAI' }

export default function DashboardPage() {
  return <DashboardClient />
}
