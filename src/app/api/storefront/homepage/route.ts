import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET() {
  try {
    // Try Prisma client first
    let sections: any[] = []
    let featured: any[] = []
    let trending: any[] = []
    let allProducts: any[] = []
    let categories: any[] = []

    try {
      const configRow = await db.setting.findUnique({ where: { id: 'homepage.sections' } })
      if (configRow?.value) {
        try { sections = JSON.parse(configRow.value) } catch { sections = [] }
      }
    } catch {}

    try {
      featured = await db.product.findMany({ where: { featured: true, status: 'active' }, take: 8, orderBy: { salesCount: 'desc' } })
    } catch {}

    try {
      trending = await db.product.findMany({ where: { trending: true, status: 'active' }, take: 6, orderBy: { salesCount: 'desc' } })
    } catch {}

    try {
      allProducts = await db.product.findMany({ where: { status: 'active' }, take: 12, orderBy: { salesCount: 'desc' } })
    } catch {}

    try {
      categories = await db.category.findMany({ orderBy: { name: 'asc' } })
    } catch {}

    return NextResponse.json({ sections, featured, trending, products: allProducts, categories })
  } catch (e) {
    console.error('[storefront.homepage]', e)
    return NextResponse.json({ sections: [], featured: [], trending: [], products: [], categories: [] })
  }
}
