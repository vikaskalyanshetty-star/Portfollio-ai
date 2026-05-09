import { Metadata } from 'next'
import { MarketClient } from '@/components/market/market-client'

export const metadata: Metadata = { title: 'Market — PortfolioAI' }

export default function MarketPage() {
  return <MarketClient />
}
