import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { Prisma } from '@prisma/client'

async function getAdminId(req: Request): Promise<string | null> {
  const cookie = req.headers.get('cookie') || ''
  const match = cookie.match(/pb-admin-session=([^;]+)/)
  if (!match) return null
  try {
    const decoded = Buffer.from(match[1], 'base64').toString('utf-8')
    const { id } = JSON.parse(decoded)
    return id
  } catch {
    return null
  }
}

// GET /api/admin-auth/me — returns current logged-in admin (from cookie)
// Uses raw SQL to bypass Prisma Client cache issues
export async function GET(req: Request) {
  try {
    const id = await getAdminId(req)
    if (!id) return NextResponse.json({ user: null })

    const rows = await db.$queryRaw(
      Prisma.sql`SELECT id, name, email, role, avatar, status, "twoFA", "lastLogin", "createdAt" FROM "AdminUser" WHERE id = ${id} LIMIT 1`
    ) as any[]

    const admin = rows[0]
    if (!admin) return NextResponse.json({ user: null })

    return NextResponse.json({
      user: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        avatar: admin.avatar,
        status: admin.status,
        twoFA: admin.twoFA,
        lastLogin: admin.lastLogin,
        createdAt: admin.createdAt,
      },
    })
  } catch (e) {
    console.error('[admin-auth.me]', e)
    return NextResponse.json({ user: null })
  }
}

// PUT /api/admin-auth/me — update current admin's profile (name, email, avatar)
export async function PUT(req: NextRequest) {
  try {
    const id = await getAdminId(req)
    if (!id) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

    const body = await req.json()
    const data: any = {}
    if (body.name !== undefined) data.name = body.name
    if (body.email !== undefined) data.email = body.email
    if (body.avatar !== undefined) data.avatar = body.avatar

    const updated = await db.adminUser.update({ where: { id }, data })
    await db.auditLog.create({
      data: { action: 'profile.update', module: 'Settings', user: updated.email, details: 'Updated own profile' },
    })

    return NextResponse.json({
      user: {
        id: updated.id,
        name: updated.name,
        email: updated.email,
        role: updated.role,
        avatar: updated.avatar,
        status: updated.status,
        twoFA: updated.twoFA,
        lastLogin: updated.lastLogin,
        createdAt: updated.createdAt,
      },
    })
  } catch (e) {
    console.error('[admin-auth.me.put]', e)
    return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 })
  }
}
