import { Metadata } from 'next'
import { AlertsClient } from '@/components/alerts/alerts-client'

export const metadata: Metadata = { title: 'Alerts — PortfolioAI' }

export default function AlertsPage() {
  return <AlertsClient />
}
