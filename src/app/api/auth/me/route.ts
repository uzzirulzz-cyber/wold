import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET /api/auth/me — returns current logged-in customer (from cookie)
export async function GET(req: Request) {
  try {
    const cookie = req.headers.get('cookie') || ''
    const match = cookie.match(/pb-session=([^;]+)/)
    if (!match) return NextResponse.json({ user: null })

    // Cookie value may be URL-encoded (e.g. %3D for '=' padding) — decode first
    const rawValue = decodeURIComponent(match[1])
    const decoded = Buffer.from(rawValue, 'base64').toString('utf-8')
    const { id } = JSON.parse(decoded)

    const customer = await db.customer.findUnique({ where: { id } })
    if (!customer) return NextResponse.json({ user: null })

    const wishlist = JSON.parse(customer.wishlist || '[]') as string[]
    return NextResponse.json({
      user: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        avatar: customer.avatar,
        phone: customer.phone,
        country: customer.country,
        walletBalance: customer.walletBalance,
        rewardPoints: customer.rewardPoints,
        totalOrders: customer.totalOrders,
        totalSpent: customer.totalSpent,
        createdAt: customer.createdAt,
      },
      wishlist,
    })
  } catch (e) {
    console.error('[auth.me]', e)
    return NextResponse.json({ user: null })
  }
}
