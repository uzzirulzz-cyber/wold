import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

async function getCustomerId(req: Request): Promise<string | null> {
  const cookie = req.headers.get('cookie') || ''
  const match = cookie.match(/pb-session=([^;]+)/)
  if (!match) return null
  try {
    const decoded = Buffer.from(match[1], 'base64').toString('utf-8')
    const { id } = JSON.parse(decoded)
    return id
  } catch {
    return null
  }
}

// GET /api/wishlist — returns the customer's wishlist product IDs + full product details
export async function GET(req: NextRequest) {
  const customerId = await getCustomerId(req)
  if (!customerId) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  const customer = await db.customer.findUnique({ where: { id: customerId } })
  if (!customer) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const wishlistIds = JSON.parse(customer.wishlist || '[]') as string[]
  const products = wishlistIds.length > 0
    ? await db.product.findMany({ where: { id: { in: wishlistIds } } })
    : []

  return NextResponse.json({ wishlist: wishlistIds, products })
}

// POST /api/wishlist — add a product to wishlist (body: { productId })
export async function POST(req: NextRequest) {
  const customerId = await getCustomerId(req)
  if (!customerId) return NextResponse.json({ error: 'Please sign in to save items to your wishlist' }, { status: 401 })

  const { productId } = await req.json()
  if (!productId) return NextResponse.json({ error: 'productId required' }, { status: 400 })

  const customer = await db.customer.findUnique({ where: { id: customerId } })
  if (!customer) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const wishlist = JSON.parse(customer.wishlist || '[]') as string[]
  if (!wishlist.includes(productId)) {
    wishlist.push(productId)
    await db.customer.update({ where: { id: customerId }, data: { wishlist: JSON.stringify(wishlist) } })
  }

  return NextResponse.json({ ok: true, wishlist, added: true })
}

// DELETE /api/wishlist?productId=xxx — remove a product from wishlist
export async function DELETE(req: NextRequest) {
  const customerId = await getCustomerId(req)
  if (!customerId) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const productId = searchParams.get('productId')
  if (!productId) return NextResponse.json({ error: 'productId required' }, { status: 400 })

  const customer = await db.customer.findUnique({ where: { id: customerId } })
  if (!customer) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  let wishlist = JSON.parse(customer.wishlist || '[]') as string[]
  wishlist = wishlist.filter((id) => id !== productId)
  await db.customer.update({ where: { id: customerId }, data: { wishlist: JSON.stringify(wishlist) } })

  return NextResponse.json({ ok: true, wishlist, removed: true })
}
