import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { NextRequest } from 'next/server'

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const alerts = await prisma.alert.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'desc' },
  })
  return Response.json({ alerts })
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { symbol, name, alertType, condition, targetValue, message } = body

  if (!symbol || !name || !alertType || !condition || targetValue == null) {
    return Response.json({ error: 'Missing fields' }, { status: 400 })
  }

  const alert = await prisma.alert.create({
    data: {
      userId: session.user.id,
      symbol,
      name,
      alertType,
      condition,
      targetValue,
      message,
    },
  })
  return Response.json({ alert }, { status: 201 })
}

export async function DELETE(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const id = req.nextUrl.searchParams.get('id')
  if (!id) return Response.json({ error: 'id required' }, { status: 400 })

  const alert = await prisma.alert.findFirst({ where: { id, userId: session.user.id } })
  if (!alert) return Response.json({ error: 'Not found' }, { status: 404 })

  await prisma.alert.delete({ where: { id } })
  return Response.json({ success: true })
}
