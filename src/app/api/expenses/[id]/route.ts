import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  try {
    const body = await req.json()
    const data: any = {}
    if (body.category !== undefined) data.category = body.category
    if (body.description !== undefined) data.description = body.description
    if (body.amount !== undefined) data.amount = Number(body.amount)
    if (body.date !== undefined) data.date = new Date(body.date)
    if (body.recurring !== undefined) data.recurring = body.recurring
    const expense = await db.expense.update({ where: { id }, data })
    return NextResponse.json({ expense })
  } catch (e) {
    return NextResponse.json({ error: 'Failed to update expense' }, { status: 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  try {
    await db.expense.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (e) {
    return NextResponse.json({ error: 'Failed to delete expense' }, { status: 500 })
  }
}
