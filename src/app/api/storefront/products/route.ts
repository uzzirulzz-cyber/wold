import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// Public storefront API — list products
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const type = searchParams.get('type') || ''
  const filter = searchParams.get('filter') || ''
  const search = searchParams.get('search') || ''
  const sort = searchParams.get('sort') || 'popular'

  try {
    // Use Prisma client with try-catch (safeFind pattern)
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

    let products: any[] = []
    try {
      products = await db.product.findMany({ where, orderBy, take: 60 })
    } catch (e) {
      console.error('[storefront.products] Prisma error, trying raw SQL:', e)
      // Fallback: raw SQL without Prisma.sql (simpler approach)
      try {
        let sql = `SELECT * FROM "Product" WHERE status = 'active'`
        const params: any[] = []
        let paramIdx = 1

        if (type) { params.push(type); sql += ` AND type = $${paramIdx++}` }
        if (filter === 'featured') sql += ` AND featured = true`
        if (filter === 'trending') sql += ` AND trending = true`
        if (search) {
          params.push(`%${search}%`); sql += ` AND (name ILIKE $${paramIdx++} OR brand ILIKE $${paramIdx++} OR category ILIKE $${paramIdx++})`
          // Fix param indices for 3 ILIKE clauses
          params.push(`%${search}%`); params.push(`%${search}%`)
        }

        if (sort === 'price-low') sql += ` ORDER BY price ASC`
        else if (sort === 'price-high') sql += ` ORDER BY price DESC`
        else if (sort === 'newest') sql += ` ORDER BY "createdAt" DESC`
        else if (sort === 'rating') sql += ` ORDER BY rating DESC`
        else sql += ` ORDER BY "salesCount" DESC`

        sql += ` LIMIT 60`

        // Use $queryRawUnsafe for maximum compatibility
        products = await db.$queryRawUnsafe(sql, ...params) as any[]
      } catch (e2) {
        console.error('[storefront.products] Raw SQL also failed:', e2)
        products = []
      }
    }

    return NextResponse.json({ products })
  } catch (e: any) {
    console.error('[storefront.products]', e?.message || e)
    return NextResponse.json({ products: [], error: 'Failed to load products' })
  }
}
