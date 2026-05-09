import { Metadata } from 'next'
import { ToolsClient } from '@/components/tools/tools-client'

export const metadata: Metadata = { title: 'Tools — PortfolioAI' }

export default function ToolsPage() {
  return <ToolsClient />
}
