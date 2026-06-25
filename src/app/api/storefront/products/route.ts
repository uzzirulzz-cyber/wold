import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// Real product images — used to auto-fix missing images (self-healing)
const REAL_PRODUCT_IMAGES: Record<string, string> = {
  'Diablo IV Unique Set': 'https://sfile.chatglm.cn/images-ppt/1f60e15f54e8.jpg',
  'Roblox 4000 Robux': 'https://sfile.chatglm.cn/images-ppt/b6626f41d85a.jpg',
  'Fortnite 2500 V-Bucks': 'https://sfile.chatglm.cn/images-ppt/d561dca08b51.jpg',
  'Valorant 1000 Points': 'https://sfile.chatglm.cn/images-ppt/1a2ff5f0fb42.jpg',
  'Mobile Legends 565 Diamonds': 'https://sfile.chatglm.cn/images-ppt/faf7b30b7e27.jpg',
  'Genshin Impact 980 Crystals': 'https://sfile.chatglm.cn/images-ppt/7355fad952ad.jpg',
  'Free Fire 1080 Diamonds': 'https://sfile.chatglm.cn/images-ppt/518cc6a65d48.jpg',
  'PUBG Mobile 660 UC': 'https://sfile.chatglm.cn/images-ppt/abaee102a3c1.jpg',
  'Spotify Family 1Y': 'https://sfile.chatglm.cn/images-ppt/d33ad7033344.jpg',
  'HBO Max 1Y': 'https://sfile.chatglm.cn/images-ppt/0a6c79e714e3.jpg',
  'Amazon Prime 1Y': 'https://sfile.chatglm.cn/images-ppt/58cfce3320bd.jpg',
  'Netflix 1 Year': 'https://sfile.chatglm.cn/images-ppt/5ea89597ec7f.jpg',
  'Crunchyroll Mega 1M': 'https://sfile.chatglm.cn/images-ppt/51282767aa1b.jpg',
  'Disney+ Premium 1M': 'https://sfile.chatglm.cn/images-ppt/57d36b39b058.jpg',
  'Spotify Premium 1M': 'https://sfile.chatglm.cn/images-ppt/14c6bdb5e7b8.png',
  'Netflix Premium 4K 1M': 'https://sfile.chatglm.cn/images-ppt/1571b0ca0571.jpg',
  'Perplexity Pro 1M': 'https://sfile.chatglm.cn/images-ppt/46a24abc6168.jpg',
  'Grammarly Premium 1Y': 'https://sfile.chatglm.cn/images-ppt/172c120c35e4.png',
  'Claude Pro 1 Month': 'https://sfile.chatglm.cn/images-ppt/e2f25c009af0.jpg',
  'Midjourney Standard 1M': 'https://sfile.chatglm.cn/images-ppt/ae3953698f92.png',
  'Adobe Photoshop 2024': 'https://sfile.chatglm.cn/images-ppt/3dd419dfe7aa.jpg',
  'PlayStation $75': 'https://sfile.chatglm.cn/images-ppt/af8ad39bedef.jpeg',
  'ChatGPT Plus 1 Month': 'https://sfile.chatglm.cn/images-ppt/1eb37fea0a0b.jpg',
  'YouTube Premium 1M': 'https://sfile.chatglm.cn/images-ppt/c441017a0b4c.jpg',
  'NordVPN 2Y Subscription': 'https://sfile.chatglm.cn/images-ppt/4e50b30a1d9f.jpg',
}

// Self-healing: fix product images in DB if they're missing real images
async function ensureProductImages(products: any[]): Promise<any[]> {
  try {
    for (const p of products) {
      const realUrl = REAL_PRODUCT_IMAGES[p.name]
      if (!realUrl) continue
      let imgs: string[] = []
      try { imgs = JSON.parse(p.images || '[]') } catch {}
      if (imgs[0] === realUrl) continue
      const newImgs = [realUrl, ...imgs.filter((u) => u !== realUrl)].slice(0, 3)
      await db.product.update({
        where: { id: p.id },
        data: { images: JSON.stringify(newImgs) },
      }).catch(() => {})
      p.images = JSON.stringify(newImgs)
    }
    return products
  } catch {
    return products
  }
}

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

    // Self-heal product images (fix any missing real images in DB)
    products = await ensureProductImages(products)

    return NextResponse.json({ products })
  } catch (e: any) {
    console.error('[storefront.products]', e?.message || e)
    return NextResponse.json({ products: [], error: 'Failed to load products' })
  }
}
