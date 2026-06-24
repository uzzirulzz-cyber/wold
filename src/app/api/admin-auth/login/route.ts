import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { Prisma } from '@prisma/client'

// POST /api/admin-auth/login — authenticate admin user
// Uses Prisma.sql for safe raw SQL that works with Postgres
export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json()
    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 })
    }

    // Use Prisma.sql for safe parameterized raw query
    const rows = await db.$queryRaw(
      Prisma.sql`SELECT id, name, email, password, role, status, avatar FROM "AdminUser" WHERE email = ${email} LIMIT 1`
    ) as any[]

    const admin = rows[0]
    if (!admin || !admin.password) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
    }

    const hashedPassword = Buffer.from(password + '|playbeat-admin-salt').toString('base64')
    if (admin.password !== hashedPassword) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
    }

    if (admin.status === 'blocked') {
      return NextResponse.json({ error: 'Your account has been suspended. Contact the Super Admin.' }, { status: 403 })
    }

    // Update last login
    await db.$executeRaw(
      Prisma.sql`UPDATE "AdminUser" SET "lastLogin" = NOW() WHERE id = ${admin.id}`
    )

    const session = Buffer.from(JSON.stringify({ id: admin.id, email: admin.email, name: admin.name, role: admin.role })).toString('base64')
    const res = NextResponse.json({
      user: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        avatar: admin.avatar,
      },
    })
    res.cookies.set('pb-admin-session', session, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    })
    return res
  } catch (e: any) {
    console.error('[admin-auth.login]', e?.message || e)
    return NextResponse.json({ error: 'Login failed: ' + (e?.message || 'unknown error') }, { status: 500 })
  }
}
