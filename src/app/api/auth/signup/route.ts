import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// POST /api/auth/signup — register a new customer
// Required: firstName, lastName, email, password, phone
export async function POST(req: NextRequest) {
  try {
    const { firstName, lastName, email, password, phone, name } = await req.json()

    // Support both new (firstName/lastName) and legacy (name) for backwards compat
    const fullName = name || `${firstName || ''} ${lastName || ''}`.trim()

    if (!firstName || !lastName) {
      return NextResponse.json({ error: 'First name and last name are required' }, { status: 400 })
    }
    if (!email || !/\S+@\S+\.\S+/.test(email)) {
      return NextResponse.json({ error: 'A valid email is required' }, { status: 400 })
    }
    if (!password || password.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 })
    }
    if (!phone || phone.trim().length < 7) {
      return NextResponse.json({ error: 'A valid mobile number is required' }, { status: 400 })
    }

    const existing = await db.customer.findUnique({ where: { email } })
    if (existing) {
      return NextResponse.json({ error: 'An account with this email already exists' }, { status: 409 })
    }

    // Simple password hashing (not bcrypt since we want zero extra deps; use base64 + salt for demo)
    // In production, use bcrypt or argon2
    const hashedPassword = Buffer.from(password + '|playbeat-salt').toString('base64')

    const customer = await db.customer.create({
      data: {
        name: fullName,
        email,
        password: hashedPassword,
        phone: phone.trim(),
        verified: true,
        status: 'active',
        avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(firstName + ' ' + lastName)}`,
      },
    })

    // Set session cookie (customer ID, base64-encoded, httpOnly)
    const session = Buffer.from(JSON.stringify({ id: customer.id, email: customer.email, name: customer.name })).toString('base64')
    const res = NextResponse.json({
      user: {
        id: customer.id,
        name: customer.name,
        firstName,
        lastName,
        email: customer.email,
        phone: customer.phone,
        avatar: customer.avatar,
      },
    })
    res.cookies.set('pb-session', session, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: '/',
    })
    return res
  } catch (e: any) {
    console.error('[auth.signup]', e?.message || e)
    return NextResponse.json({ error: 'Signup failed: ' + (e?.message || 'unknown error') }, { status: 500 })
  }
}
