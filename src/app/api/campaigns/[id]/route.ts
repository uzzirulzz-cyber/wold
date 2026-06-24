import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await req.json()
  const campaign = await db.campaign.update({ where: { id }, data: { status: body.status } })
  return NextResponse.json({ campaign })
}
