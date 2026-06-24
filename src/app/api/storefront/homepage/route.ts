import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

// Public storefront API — fetch published homepage config + products
// GET /api/storefront/homepage → { sections, featured, trending, products, categories }
export async function GET() {
  try {
    const configRow = await db.setting.findUnique({ where: { id: 'homepage.sections' } })
    let sections: any[] = []
    if (configRow?.value) {
      try { sections = JSON.parse(configRow.value) } catch { sections = [] }
    }

    // Fetch products for storefront sections
    const [featured, trending, allProducts, categories] = await Promise.all([
      db.product.findMany({ where: { featured: true, status: 'active' }, take: 8, orderBy: { salesCount: 'desc' } }),
      db.product.findMany({ where: { trending: true, status: 'active' }, take: 6, orderBy: { salesCount: 'desc' } }),
      db.product.findMany({ where: { status: 'active' }, take: 12, orderBy: { salesCount: 'desc' } }),
      db.category.findMany(),
    ])

    return NextResponse.json({
      sections,
      featured,
      trending,
      products: allProducts,
      categories,
    })
  } catch (e) {
    console.error('[storefront.homepage]', e)
    return NextResponse.json({ error: 'Failed to load storefront' }, { status: 500 })
  }
}
