import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

// Real product images fetched via image-search (OSS-hosted, stable URLs)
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

// GET /api/setup-storefront — ensures products + homepage sections exist, AND fixes hero images + product images
// Safe to run on every deploy (idempotent — uses upsert, only updates if needed)
export async function GET() {
  try {
    const results: string[] = []

    const productCount = await db.product.count()
    results.push(`Products in DB: ${productCount}`)

    if (productCount === 0) {
      return NextResponse.json({ ok: false, results, message: 'No products in database. Ensure DATABASE_URL env var is set on Vercel.' })
    }

    // === 1. Ensure homepage sections exist (create if missing) ===
    const homepageSetting = await db.setting.findUnique({ where: { id: 'homepage.sections' } })
    if (!homepageSetting?.value) {
      const sections = [
        { id: 'sec-1', type: 'announcement', label: 'Announcement Bar', icon: 'announcement', gradient: 'from-emerald-500 to-cyan-500', visible: true, title: '🎉 Free delivery on orders over Rs 5,000 — Limited time only!', subtitle: '', buttonText: '', bgColor: '', imageUrl: '', image2Url: '', productCount: 0, items: [] },
        { id: 'sec-2', type: 'navigation', label: 'Navigation', icon: 'navigation', gradient: 'from-cyan-500 to-blue-500', visible: true, title: 'Main Menu', subtitle: '', buttonText: '', bgColor: '', imageUrl: '', image2Url: '', productCount: 0, items: [] },
        { id: 'sec-3', type: 'hero', label: 'Hero Banner', icon: 'hero', gradient: 'from-red-500 to-orange-500', visible: true, title: 'Mega Gaming Sale', subtitle: 'Up to 60% off top game keys & software', buttonText: 'Shop Now', bgColor: '#ef4444', imageUrl: '/hero-gamer-setup.jpg', image2Url: '/hero-rgb-keyboard.jpg', productCount: 0, items: [] },
        { id: 'sec-4', type: 'featured', label: 'Featured Products', icon: 'featured', gradient: 'from-orange-500 to-amber-500', visible: true, title: 'Featured', subtitle: '', buttonText: '', bgColor: '', imageUrl: '', image2Url: '', productCount: 8, items: [] },
        { id: 'sec-5', type: 'trending', label: 'Trending', icon: 'trending', gradient: 'from-red-500 to-rose-500', visible: true, title: 'Trending Now', subtitle: '', buttonText: '', bgColor: '', imageUrl: '', image2Url: '', productCount: 6, items: [] },
        { id: 'sec-6', type: 'categories', label: 'Categories', icon: 'categories', gradient: 'from-blue-500 to-indigo-500', visible: true, title: 'Shop by Category', subtitle: '', buttonText: '', bgColor: '', imageUrl: '', image2Url: '', productCount: 0, items: [] },
        { id: 'sec-7', type: 'faq', label: 'FAQ', icon: 'faq', gradient: 'from-slate-500 to-slate-700', visible: true, title: 'Frequently Asked Questions', subtitle: '', buttonText: '', bgColor: '', imageUrl: '', image2Url: '', productCount: 0, items: [{ q: 'How do I receive my key?', a: 'Keys are emailed instantly after payment.' }, { q: 'Are keys legitimate?', a: 'Yes — all keys are sourced from authorized distributors.' }] },
        { id: 'sec-8', type: 'footer', label: 'Footer', icon: 'footer', gradient: 'from-slate-600 to-slate-800', visible: true, title: 'Playbeat.Digital', subtitle: '', buttonText: '', bgColor: '', imageUrl: '', image2Url: '', productCount: 0, items: [] },
      ]
      await db.setting.upsert({ where: { id: 'homepage.sections' }, create: { id: 'homepage.sections', value: JSON.stringify(sections) }, update: { value: JSON.stringify(sections) } })
      results.push('✅ Homepage sections created (8 sections) with custom hero images')
    } else {
      results.push('✅ Homepage sections already exist')
    }

    // === 2. FIX hero section images (idempotent — always set to custom images) ===
    try {
      const hsRow = await db.setting.findUnique({ where: { id: 'homepage.sections' } })
      if (hsRow?.value) {
        const sections = JSON.parse(hsRow.value)
        const heroIdx = sections.findIndex((s: any) => s.type === 'hero')
        if (heroIdx !== -1) {
          const hero = sections[heroIdx]
          const needsFix = hero.imageUrl !== '/hero-gamer-setup.jpg' || hero.image2Url !== '/hero-rgb-keyboard.jpg'
          if (needsFix) {
            hero.imageUrl = '/hero-gamer-setup.jpg'
            hero.image2Url = '/hero-rgb-keyboard.jpg'
            await db.setting.update({ where: { id: 'homepage.sections' }, data: { value: JSON.stringify(sections) } })
            results.push('✅ Hero section images fixed → /hero-gamer-setup.jpg + /hero-rgb-keyboard.jpg')
          } else {
            results.push('✅ Hero section images already correct')
          }
        }
      }
    } catch (e: any) {
      results.push(`⚠️ Could not fix hero images: ${e?.message || e}`)
    }

    // === 3. FIX product images (idempotent — only update products missing real images) ===
    try {
      const products = await db.product.findMany({ select: { id: true, name: true, images: true } })
      let imgUpdated = 0
      for (const p of products) {
        const realUrl = REAL_PRODUCT_IMAGES[p.name]
        if (!realUrl) continue
        let imgs: string[] = []
        try { imgs = JSON.parse(p.images || '[]') } catch {}
        if (imgs[0] === realUrl) continue // already has the real image
        const newImgs = [realUrl, ...imgs.filter((u) => u !== realUrl)].slice(0, 3)
        await db.product.update({ where: { id: p.id }, data: { images: JSON.stringify(newImgs) } })
        imgUpdated++
      }
      results.push(imgUpdated > 0 ? `✅ ${imgUpdated} products updated with real images` : '✅ Product images already correct')
    } catch (e: any) {
      results.push(`⚠️ Could not fix product images: ${e?.message || e}`)
    }

    const activeProducts = await db.product.count({ where: { status: 'active' } })
    const featured = await db.product.count({ where: { featured: true, status: 'active' } })
    const trending = await db.product.count({ where: { trending: true, status: 'active' } })
    results.push(`Active: ${activeProducts} | Featured: ${featured} | Trending: ${trending}`)

    return NextResponse.json({ ok: true, results, message: 'Storefront ready! Customizations applied. Visit / to see it.', stats: { totalProducts: productCount, activeProducts, featured, trending } })
  } catch (e: any) {
    console.error('[setup-storefront]', e)
    return NextResponse.json({ error: 'Failed: ' + (e?.message || 'unknown') }, { status: 500 })
  }
}
