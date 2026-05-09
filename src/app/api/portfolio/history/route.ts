import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { NextRequest } from 'next/server'

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const range = req.nextUrl.searchParams.get('range') || '1Y'
  const days = range === '1M' ? 30 : range === '3M' ? 90 : range === '6M' ? 180 : range === '1Y' ? 365 : 730
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000)

  const snapshots = await prisma.portfolioSnapshot.findMany({
    where: { userId: session.user.id, date: { gte: since } },
    orderBy: { date: 'asc' },
    select: { date: true, totalValue: true, totalInvested: true },
  })

  const data = snapshots.map((s: { date: Date; totalValue: number; totalInvested: number }) => ({
    date: s.date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
    value: s.totalValue,
    invested: s.totalInvested,
  }))

  return Response.json(data)
}
