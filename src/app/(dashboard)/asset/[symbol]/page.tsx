import { Metadata } from 'next'
import { AssetDetailClient } from '@/components/asset/asset-detail-client'

export async function generateMetadata({ params }: { params: Promise<{ symbol: string }> }): Promise<Metadata> {
  const { symbol } = await params
  return { title: `${decodeURIComponent(symbol)} Analysis — PortfolioAI` }
}

export default async function AssetDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ symbol: string }>
  searchParams: Promise<{ type?: string; exchange?: string }>
}) {
  const { symbol } = await params
  const { type, exchange } = await searchParams
  return <AssetDetailClient symbol={decodeURIComponent(symbol)} assetType={type} exchange={exchange} />
}
