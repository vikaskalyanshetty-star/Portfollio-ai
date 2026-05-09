import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { NextRequest } from 'next/server'

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  const goals = await prisma.goal.findMany({ where: { userId: session.user.id }, orderBy: { createdAt: 'asc' } })
  return Response.json({ goals })
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  const { name, targetAmount, targetDate, monthlyTarget, category } = await req.json()
  const goal = await prisma.goal.create({
    data: { userId: session.user.id, name, targetAmount, targetDate: new Date(targetDate), monthlyTarget, category },
  })
  return Response.json({ goal }, { status: 201 })
}
