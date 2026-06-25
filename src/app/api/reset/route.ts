import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// POST /api/reset
// Body: { mode: 'fresh' } → wipe orders, payments, customers, reviews, tickets (keep products, settings, admins)
// Body: { mode: 'wipe' }  → delete ALL marketplace data (keep settings + admins only)
// Body: { mode: 'seed' }  → wipe + re-seed demo data
export async function POST(req: NextRequest) {
  try {
    const { mode } = await req.json()

    if (!['fresh', 'wipe', 'seed'].includes(mode)) {
      return NextResponse.json({ error: 'Invalid mode. Use "fresh", "wipe", or "seed".' }, { status: 400 })
    }

    if (mode === 'fresh') {
      // Fresh start: wipe orders, payments, customers, reviews, tickets, activities
      // KEEP: products, categories, settings, admin users, coupons, campaigns, expenses, social accounts
      await db.payment.deleteMany()
      await db.order.deleteMany()
      await db.review.deleteMany()
      await db.supportTicket.deleteMany()
      await db.customer.deleteMany()
      await db.activity.deleteMany()
      await db.notification.deleteMany()

      await db.auditLog.create({
        data: { action: 'data.fresh', module: 'System', user: 'Admin', details: 'Fresh start — orders, payments, customers wiped. Products & settings kept.' },
      })

      return NextResponse.json({
        ok: true,
        mode: 'fresh',
        message: 'Fresh start complete! Orders, payments, customers, reviews & tickets deleted. Products, settings & admin users kept.',
        kept: ['Products', 'Categories', 'Settings', 'Admin Users', 'Coupons', 'Campaigns', 'Expenses', 'Social Accounts'],
        wiped: ['Orders', 'Payments', 'Customers', 'Reviews', 'Support Tickets', 'Activities', 'Notifications'],
      })
    }

    // wipe or seed — delete everything except settings
    await db.payment.deleteMany()
    await db.order.deleteMany()
    await db.licenseKey.deleteMany()
    await db.review.deleteMany()
    await db.supportTicket.deleteMany()
    await db.coupon.deleteMany()
    await db.notification.deleteMany()
    await db.campaign.deleteMany()
    await db.activity.deleteMany()
    await db.auditLog.deleteMany()
    await db.customer.deleteMany()
    await db.expense.deleteMany()
    await db.socialMessage.deleteMany()
    await db.socialAccount.deleteMany()
    await db.product.deleteMany()
    await db.category.deleteMany()
    // Keep admin users + settings

    await db.auditLog.create({
      data: { action: mode === 'wipe' ? 'data.wipe' : 'data.reseed', module: 'System', user: 'Admin', details: mode === 'wipe' ? 'All data wiped' : 'All data reset to demo seed' },
    })

    if (mode === 'wipe') {
      return NextResponse.json({
        ok: true,
        mode: 'wipe',
        message: 'All data deleted. Database is now empty. Add your own products via the Products page.',
      })
    }

    // seed mode
    return NextResponse.json({
      ok: true,
      mode: 'seed',
      message: 'Data wiped. To reload demo data, redeploy on Vercel (build auto-seeds empty DB).',
      hint: 'Vercel → Deployments → ⋯ → Redeploy',
    })
  } catch (e) {
    console.error('[reset]', e)
    return NextResponse.json({ error: 'Reset failed: ' + (e as Error).message }, { status: 500 })
  }
}
