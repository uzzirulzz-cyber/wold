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
  } catch { return null }
}

export async function GET(req: Request) {
  try {
    const id = await getAdminId(req)
    if (!id) return NextResponse.json({ user: null })

    // Try raw SQL first
    try {
      const rows = await db.$queryRaw(
        Prisma.sql`SELECT id, name, email, role, avatar, status, "twoFA", "lastLogin", "createdAt" FROM "AdminUser" WHERE id = ${id} LIMIT 1`
      ) as any[]
      if (rows[0]) {
        return NextResponse.json({ user: rows[0] })
      }
    } catch {}

    // Fallback to Prisma
    const admin = await db.adminUser.findUnique({ where: { id } })
    if (!admin) return NextResponse.json({ user: null })

    return NextResponse.json({
      user: {
        id: admin.id, name: admin.name, email: admin.email, role: admin.role,
        avatar: admin.avatar, status: admin.status, twoFA: admin.twoFA,
        lastLogin: admin.lastLogin, createdAt: admin.createdAt,
      },
    })
  } catch (e) {
    console.error('[admin-auth.me]', e)
    return NextResponse.json({ user: null })
  }
}

export async function PUT(req: NextRequest) {
  try {
    const id = await getAdminId(req)
    if (!id) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

    const body = await req.json()
    const data: any = {}
    if (body.name !== undefined) data.name = body.name
    if (body.email !== undefined) data.email = body.email
    if (body.avatar !== undefined) data.avatar = body.avatar

    try {
      const updated = await db.adminUser.update({ where: { id }, data })
      return NextResponse.json({ user: updated })
    } catch {
      return NextResponse.json({ error: 'Failed to update' }, { status: 500 })
    }
  } catch (e) {
    return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 })
  }
}
