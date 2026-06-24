import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { Prisma } from '@prisma/client'

export async function GET() {
  try {
    // Use raw SQL to bypass Prisma client cache issues
    let sections: any[] = []
    try {
      const rows = await db.$queryRaw(Prisma.sql`SELECT value FROM "Setting" WHERE id = 'homepage.sections' LIMIT 1`) as any[]
      if (rows[0]?.value) {
        try { sections = JSON.parse(rows[0].value) } catch { sections = [] }
      }
    } catch {}

    let featured: any[] = []
    let trending: any[] = []
    let allProducts: any[] = []
    let categories: any[] = []

    try {
      featured = await db.$queryRaw(Prisma.sql`SELECT * FROM "Product" WHERE featured = true AND status = 'active' ORDER BY "salesCount" DESC LIMIT 8`) as any[]
    } catch { try { featured = await db.product.findMany({ where: { featured: true, status: 'active' }, take: 8, orderBy: { salesCount: 'desc' } }) } catch {} }

    try {
      trending = await db.$queryRaw(Prisma.sql`SELECT * FROM "Product" WHERE trending = true AND status = 'active' ORDER BY "salesCount" DESC LIMIT 6`) as any[]
    } catch { try { trending = await db.product.findMany({ where: { trending: true, status: 'active' }, take: 6, orderBy: { salesCount: 'desc' } }) } catch {} }

    try {
      allProducts = await db.$queryRaw(Prisma.sql`SELECT * FROM "Product" WHERE status = 'active' ORDER BY "salesCount" DESC LIMIT 12`) as any[]
    } catch { try { allProducts = await db.product.findMany({ where: { status: 'active' }, take: 12, orderBy: { salesCount: 'desc' } }) } catch {} }

    try {
      categories = await db.$queryRaw(Prisma.sql`SELECT * FROM "Category" ORDER BY name ASC`) as any[]
    } catch { try { categories = await db.category.findMany({ orderBy: { name: 'asc' } }) } catch {} }

    return NextResponse.json({ sections, featured, trending, products: allProducts, categories })
  } catch (e) {
    console.error('[storefront.homepage]', e)
    return NextResponse.json({ sections: [], featured: [], trending: [], products: [], categories: [], error: 'Failed to load' })
  }
}
