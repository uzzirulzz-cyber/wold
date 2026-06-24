import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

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

// PUT /api/admin-auth/password — change current admin's password
// Body: { currentPassword, newPassword }
export async function PUT(req: NextRequest) {
  try {
    const adminId = await getAdminId(req)
    if (!adminId) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

    const { currentPassword, newPassword } = await req.json()
    if (!currentPassword || !newPassword) {
      return NextResponse.json({ error: 'Current password and new password are required' }, { status: 400 })
    }
    if (newPassword.length < 6) {
      return NextResponse.json({ error: 'New password must be at least 6 characters' }, { status: 400 })
    }

    const admin = await db.adminUser.findUnique({ where: { id: adminId } })
    if (!admin || !admin.password) {
      return NextResponse.json({ error: 'Account not found' }, { status: 404 })
    }

    const currentHashed = Buffer.from(currentPassword + '|playbeat-admin-salt').toString('base64')
    if (admin.password !== currentHashed) {
      return NextResponse.json({ error: 'Current password is incorrect' }, { status: 403 })
    }

    const newHashed = Buffer.from(newPassword + '|playbeat-admin-salt').toString('base64')
    await db.adminUser.update({ where: { id: adminId }, data: { password: newHashed } })

    await db.auditLog.create({
      data: { action: 'password.change', module: 'Security', user: admin.email, details: 'Changed own password' },
    })

    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('[admin-auth.password]', e)
    return NextResponse.json({ error: 'Failed to change password' }, { status: 500 })
  }
}
