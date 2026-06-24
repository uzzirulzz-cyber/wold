import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// Public storefront API — list products with optional type/filter
// GET /api/storefront/products?type=Games&search=cyber&sort=popular
// GET /api/storefront/products?filter=featured  (or "trending")
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const type = searchParams.get('type') || ''
  const filter = searchParams.get('filter') || ''
  const search = searchParams.get('search') || ''
  const sort = searchParams.get('sort') || 'popular'

  const where: any = { status: 'active' }
  if (type) where.type = type
  if (filter === 'featured') where.featured = true
  if (filter === 'trending') where.trending = true
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { brand: { contains: search } },
      { category: { contains: search } },
    ]
  }

  let orderBy: any = { salesCount: 'desc' }
  if (sort === 'price-low') orderBy = { price: 'asc' }
  else if (sort === 'price-high') orderBy = { price: 'desc' }
  else if (sort === 'newest') orderBy = { createdAt: 'desc' }
  else if (sort === 'rating') orderBy = { rating: 'desc' }

  const products = await db.product.findMany({ where, orderBy, take: 60 })
  return NextResponse.json({ products })
}
