import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// POST /api/auth/login — authenticate customer
export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json()
    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 })
    }

    const customer = await db.customer.findUnique({ where: { email } })
    if (!customer || !customer.password) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
    }

    const hashedPassword = Buffer.from(password + '|playbeat-salt').toString('base64')
    if (customer.password !== hashedPassword) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
    }

    if (customer.status === 'blocked') {
      return NextResponse.json({ error: 'Your account has been suspended. Contact support.' }, { status: 403 })
    }

    const session = Buffer.from(JSON.stringify({ id: customer.id, email: customer.email, name: customer.name })).toString('base64')
    const res = NextResponse.json({
      user: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        avatar: customer.avatar,
      },
    })
    res.cookies.set('pb-session', session, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    })
    return res
  } catch (e) {
    console.error('[auth.login]', e)
    return NextResponse.json({ error: 'Login failed' }, { status: 500 })
  }
}
