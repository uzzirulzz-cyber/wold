import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

// Real product images (same as setup-storefront) — used to auto-fix missing images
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

// Self-healing: if hero images are missing, fix them in the DB before returning
async function ensureHeroImages(sections: any[]): Promise<any[]> {
  try {
    const heroIdx = sections.findIndex((s) => s.type === 'hero')
    if (heroIdx === -1) return sections
    const hero = sections[heroIdx]
    const needsFix = !hero.imageUrl || hero.imageUrl === '' || !hero.image2Url
    if (!needsFix) return sections

    hero.imageUrl = '/hero-gamer-setup.jpg'
    hero.image2Url = '/hero-rgb-keyboard.jpg'
    // Persist the fix
    await db.setting.update({
      where: { id: 'homepage.sections' },
      data: { value: JSON.stringify(sections) },
    }).catch(() => {})
    console.log('[storefront.homepage] Auto-fixed hero images')
    return sections
  } catch {
    return sections
  }
}

// Self-healing: if a product is missing its real image, fix it in the DB
async function ensureProductImages(products: any[]): Promise<any[]> {
  try {
    let updated = false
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
      updated = true
    }
    if (updated) console.log('[storefront.homepage] Auto-fixed product images')
    return products
  } catch {
    return products
  }
}

export async function GET() {
  try {
    let sections: any[] = []
    let featured: any[] = []
    let trending: any[] = []
    let allProducts: any[] = []
    let categories: any[] = []

    try {
      const configRow = await db.setting.findUnique({ where: { id: 'homepage.sections' } })
      if (configRow?.value) {
        try { sections = JSON.parse(configRow.value) } catch { sections = [] }
        // Self-heal hero images if missing
        sections = await ensureHeroImages(sections)
      }
    } catch {}

    try {
      featured = await db.product.findMany({ where: { featured: true, status: 'active' }, take: 8, orderBy: { salesCount: 'desc' } })
      featured = await ensureProductImages(featured)
    } catch {}

    try {
      trending = await db.product.findMany({ where: { trending: true, status: 'active' }, take: 6, orderBy: { salesCount: 'desc' } })
      trending = await ensureProductImages(trending)
    } catch {}

    try {
      allProducts = await db.product.findMany({ where: { status: 'active' }, take: 12, orderBy: { salesCount: 'desc' } })
      allProducts = await ensureProductImages(allProducts)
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
