import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { NextRequest } from 'next/server'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  const body = await req.json()

  const holding = await prisma.holding.findFirst({ where: { id, userId: session.user.id } })
  if (!holding) return Response.json({ error: 'Not found' }, { status: 404 })

  const updated = await prisma.holding.update({
    where: { id },
    data: {
      quantity: body.quantity ?? holding.quantity,
      avgBuyPrice: body.avgBuyPrice ?? holding.avgBuyPrice,
      notes: body.notes ?? holding.notes,
      sector: body.sector ?? holding.sector,
      sipAmount: body.sipAmount ?? holding.sipAmount,
      sipDate: body.sipDate ?? holding.sipDate,
    },
  })
  return Response.json({ holding: updated })
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params

  const holding = await prisma.holding.findFirst({ where: { id, userId: session.user.id } })
  if (!holding) return Response.json({ error: 'Not found' }, { status: 404 })

  await prisma.holding.delete({ where: { id } })
  return Response.json({ success: true })
}
