import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET /api/setup-storefront — ensures products + homepage sections exist
export async function GET() {
  try {
    const results: string[] = []

    const productCount = await db.product.count()
    results.push(`Products in DB: ${productCount}`)

    if (productCount === 0) {
      return NextResponse.json({ ok: false, results, message: 'No products in database. Ensure DATABASE_URL env var is set on Vercel.' })
    }

    // Ensure homepage sections
    const homepageSetting = await db.setting.findUnique({ where: { id: 'homepage.sections' } })
    if (!homepageSetting?.value) {
      const sections = [
        { id: 'sec-1', type: 'announcement', label: 'Announcement Bar', icon: 'announcement', gradient: 'from-emerald-500 to-cyan-500', visible: true, title: '🎉 Free delivery on orders over Rs 5,000 — Limited time only!', subtitle: '', buttonText: '', bgColor: '', imageUrl: '', productCount: 0, items: [] },
        { id: 'sec-2', type: 'navigation', label: 'Navigation', icon: 'navigation', gradient: 'from-cyan-500 to-blue-500', visible: true, title: 'Main Menu', subtitle: '', buttonText: '', bgColor: '', imageUrl: '', productCount: 0, items: [] },
        { id: 'sec-3', type: 'hero', label: 'Hero Banner', icon: 'hero', gradient: 'from-red-500 to-orange-500', visible: true, title: 'Mega Gaming Sale', subtitle: 'Up to 60% off top game keys & software', buttonText: 'Shop Now', bgColor: '#ef4444', imageUrl: '', productCount: 0, items: [] },
        { id: 'sec-4', type: 'featured', label: 'Featured Products', icon: 'featured', gradient: 'from-orange-500 to-amber-500', visible: true, title: 'Featured', subtitle: '', buttonText: '', bgColor: '', imageUrl: '', productCount: 8, items: [] },
        { id: 'sec-5', type: 'trending', label: 'Trending', icon: 'trending', gradient: 'from-red-500 to-rose-500', visible: true, title: 'Trending Now', subtitle: '', buttonText: '', bgColor: '', imageUrl: '', productCount: 6, items: [] },
        { id: 'sec-6', type: 'categories', label: 'Categories', icon: 'categories', gradient: 'from-blue-500 to-indigo-500', visible: true, title: 'Shop by Category', subtitle: '', buttonText: '', bgColor: '', imageUrl: '', productCount: 0, items: [] },
        { id: 'sec-7', type: 'faq', label: 'FAQ', icon: 'faq', gradient: 'from-slate-500 to-slate-700', visible: true, title: 'Frequently Asked Questions', subtitle: '', buttonText: '', bgColor: '', imageUrl: '', productCount: 0, items: [{ q: 'How do I receive my key?', a: 'Keys are emailed instantly after payment.' }, { q: 'Are keys legitimate?', a: 'Yes — all keys are sourced from authorized distributors.' }] },
        { id: 'sec-8', type: 'footer', label: 'Footer', icon: 'footer', gradient: 'from-slate-600 to-slate-800', visible: true, title: 'Playbeat.Digital', subtitle: '', buttonText: '', bgColor: '', imageUrl: '', productCount: 0, items: [] },
      ]
      await db.setting.upsert({ where: { id: 'homepage.sections' }, create: { id: 'homepage.sections', value: JSON.stringify(sections) }, update: { value: JSON.stringify(sections) } })
      results.push('✅ Homepage sections created (8 sections)')
    } else {
      results.push('✅ Homepage sections already exist')
    }

    const activeProducts = await db.product.count({ where: { status: 'active' } })
    const featured = await db.product.count({ where: { featured: true, status: 'active' } })
    const trending = await db.product.count({ where: { trending: true, status: 'active' } })
    results.push(`Active: ${activeProducts} | Featured: ${featured} | Trending: ${trending}`)

    return NextResponse.json({ ok: true, results, message: 'Storefront ready! Visit / to see it.', stats: { totalProducts: productCount, activeProducts, featured, trending } })
  } catch (e: any) {
    console.error('[setup-storefront]', e)
    return NextResponse.json({ error: 'Failed: ' + (e?.message || 'unknown') }, { status: 500 })
  }
}
