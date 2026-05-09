import { Metadata } from 'next'
import { GoalsClient } from '@/components/goals/goals-client'

export const metadata: Metadata = { title: 'Goals — PortfolioAI' }

export default function GoalsPage() {
  return <GoalsClient />
}
