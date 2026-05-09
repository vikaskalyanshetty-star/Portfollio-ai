import { Metadata } from 'next'
import { InsightsClient } from '@/components/insights/insights-client'

export const metadata: Metadata = { title: 'AI Insights — PortfolioAI' }

export default function InsightsPage() {
  return <InsightsClient />
}
