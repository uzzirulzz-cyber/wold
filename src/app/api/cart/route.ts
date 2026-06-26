import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

async function getCustomerId(req: Request): Promise<string | null> {
  const cookie = req.headers.get('cookie') || ''
  const match = cookie.match(/pb-session=([^;]+)/)
  if (!match) return null
  try {
    // Cookie value may be URL-encoded — decode first
    const rawValue = decodeURIComponent(match[1])
    const decoded = Buffer.from(rawValue, 'base64').toString('utf-8')
    const { id } = JSON.parse(decoded)
    return id
  } catch {
    // Fallback: try without URL decode
    try {
      const decoded = Buffer.from(match[1], 'base64').toString('utf-8')
      const { id } = JSON.parse(decoded)
      return id
    } catch { return null }
  }
}

// GET /api/cart — list cart items for the logged-in customer
export async function GET(req: NextRequest) {
  try {
    const customerId = await getCustomerId(req)
    if (!customerId) return NextResponse.json({ items: [], total: 0 })

    let items: any[] = []
    try {
      items = await db.cart.findMany({ where: { customerId }, orderBy: { createdAt: 'desc' } })
    } catch {
      // Table might not exist on Vercel — return empty
      return NextResponse.json({ items: [], total: 0 })
    }

    const total = items.reduce((s, i) => s + i.price * i.quantity, 0)
    const count = items.reduce((s, i) => s + i.quantity, 0)
    return NextResponse.json({ items, total: Math.round(total * 100) / 100, count })
  } catch (e) {
    console.error('[cart.get]', e)
    return NextResponse.json({ items: [], total: 0, count: 0 })
  }
}

// POST /api/cart — add item to cart
export async function POST(req: NextRequest) {
  try {
    const customerId = await getCustomerId(req)
    if (!customerId) return NextResponse.json({ error: 'Please sign in to add items to cart' }, { status: 401 })

    const { productId, productName, productType, duration, price, image } = await req.json()

    // Check if item already in cart (same product + duration)
    let existing: any = null
    try {
      existing = await db.cart.findFirst({ where: { customerId, productId, duration } })
    } catch {}

    if (existing) {
      // Increment quantity
      try {
        const updated = await db.cart.update({ where: { id: existing.id }, data: { quantity: existing.quantity + 1 } })
        return NextResponse.json({ ok: true, item: updated, message: 'Quantity updated in cart' })
      } catch {}
    }

    const item = await db.cart.create({
      data: { customerId, productId, productName, productType, duration: duration || '1 Month', price: Number(price), image: image || null },
    })
    return NextResponse.json({ ok: true, item, message: 'Added to cart' })
  } catch (e: any) {
    console.error('[cart.post]', e)
    return NextResponse.json({ error: 'Failed to add to cart' }, { status: 500 })
  }
}
