import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { Prisma } from '@prisma/client'

// Public storefront API — list products
// Uses raw SQL to bypass Prisma client cache issues on Vercel
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const type = searchParams.get('type') || ''
  const filter = searchParams.get('filter') || ''
  const search = searchParams.get('search') || ''
  const sort = searchParams.get('sort') || 'popular'

  try {
    // Build SQL query dynamically
    let whereClause = `WHERE status = 'active'`
    const params: any[] = []

    if (type) {
      params.push(type)
      whereClause += ` AND type = $${params.length}`
    }
    if (filter === 'featured') {
      whereClause += ` AND featured = true`
    }
    if (filter === 'trending') {
      whereClause += ` AND trending = true`
    }
    if (search) {
      params.push(`%${search}%`)
      whereClause += ` AND (name ILIKE $${params.length} OR brand ILIKE $${params.length} OR category ILIKE $${params.length})`
    }

    let orderClause = `ORDER BY "salesCount" DESC`
    if (sort === 'price-low') orderClause = `ORDER BY price ASC`
    else if (sort === 'price-high') orderClause = `ORDER BY price DESC`
    else if (sort === 'newest') orderClause = `ORDER BY "createdAt" DESC`
    else if (sort === 'rating') orderClause = `ORDER BY rating DESC`

    const sql = `SELECT * FROM "Product" ${whereClause} ${orderClause} LIMIT 60`

    let products: any[] = []
    try {
      products = await db.$queryRaw(Prisma.sql([sql], ...params)) as any[]
    } catch {
      // Fallback to Prisma client
      const where: any = { status: 'active' }
      if (type) where.type = type
      if (filter === 'featured') where.featured = true
      if (filter === 'trending') where.trending = true
      if (search) {
        where.OR = [{ name: { contains: search } }, { brand: { contains: search } }, { category: { contains: search } }]
      }
      let orderBy: any = { salesCount: 'desc' }
      if (sort === 'price-low') orderBy = { price: 'asc' }
      else if (sort === 'price-high') orderBy = { price: 'desc' }
      else if (sort === 'newest') orderBy = { createdAt: 'desc' }
      else if (sort === 'rating') orderBy = { rating: 'desc' }
      products = await db.product.findMany({ where, orderBy, take: 60 })
    }

    return NextResponse.json({ products })
  } catch (e: any) {
    console.error('[storefront.products]', e?.message || e)
    return NextResponse.json({ products: [], error: 'Failed to load products' })
  }
}
