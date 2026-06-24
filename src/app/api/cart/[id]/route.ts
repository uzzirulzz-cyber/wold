import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// PUT /api/cart/[id] — update quantity
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  try {
    const { quantity } = await req.json()
    if (quantity <= 0) {
      await db.cart.delete({ where: { id } })
      return NextResponse.json({ ok: true, removed: true })
    }
    const item = await db.cart.update({ where: { id }, data: { quantity: Number(quantity) } })
    return NextResponse.json({ ok: true, item })
  } catch {
    return NextResponse.json({ error: 'Failed to update' }, { status: 500 })
  }
}

// DELETE /api/cart/[id] — remove item
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  try {
    await db.cart.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'Failed to delete' }, { status: 500 })
  }
}
