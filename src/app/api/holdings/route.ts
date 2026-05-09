import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { NextRequest } from 'next/server'

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const holdings = await prisma.holding.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'desc' },
  })
  return Response.json({ holdings })
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { symbol, name, assetType, exchange, sector, quantity, avgBuyPrice, buyDate, notes, isSIP, sipAmount, sipDate, syncMode } = body

  if (!symbol || !name || !assetType || !quantity || !avgBuyPrice) {
    return Response.json({ error: 'Missing required fields' }, { status: 400 })
  }

  const existing = await prisma.holding.findFirst({
    where: { userId: session.user.id, symbol },
  })

  let holding
  if (existing) {
    if (syncMode) {
      // CSV sync: replace with latest values from broker
      holding = await prisma.holding.update({
        where: { id: existing.id },
        data: { quantity, avgBuyPrice, name, updatedAt: new Date() },
      })
    } else {
      // Manual buy more: weighted average accumulation
      const newQty = existing.quantity + quantity
      const newAvg = (existing.avgBuyPrice * existing.quantity + avgBuyPrice * quantity) / newQty
      holding = await prisma.holding.update({
        where: { id: existing.id },
        data: { quantity: newQty, avgBuyPrice: newAvg, updatedAt: new Date() },
      })
    }
  } else {
    holding = await prisma.holding.create({
      data: {
        userId: session.user.id,
        symbol,
        name,
        assetType,
        exchange,
        sector,
        quantity,
        avgBuyPrice,
        buyDate: buyDate ? new Date(buyDate) : undefined,
        notes,
        isSIP: isSIP || false,
        sipAmount,
        sipDate,
      },
    })
  }

  // Log transaction
  await prisma.transaction.create({
    data: {
      userId: session.user.id,
      holdingId: holding.id,
      symbol,
      name,
      assetType,
      type: isSIP ? 'SIP' : 'BUY',
      quantity,
      price: avgBuyPrice,
      amount: quantity * avgBuyPrice,
      date: buyDate ? new Date(buyDate) : new Date(),
      notes,
    },
  })

  return Response.json({ holding }, { status: 201 })
}
