import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET /api/me → returns the current logged-in admin user's profile
// (For now, we use the Super Admin as the "current user" since there's no auth yet.
//  When you add real auth, replace this with the session user.)
export async function GET() {
  try {
    // Find the Super Admin (or first admin user) as the "current" user
    let me = await db.adminUser.findFirst({ where: { role: 'Super Admin' } })
    if (!me) me = await db.adminUser.findFirst({ orderBy: { createdAt: 'asc' } })
    if (!me) {
      return NextResponse.json({ error: 'No admin user found' }, { status: 404 })
    }
    return NextResponse.json({ user: me })
  } catch (e) {
    console.error('[me.get]', e)
    return NextResponse.json({ error: 'Failed to load profile' }, { status: 500 })
  }
}

// PUT /api/me → update the current admin user's profile (name, avatar, email)
export async function PUT(req: NextRequest) {
  try {
    let me = await db.adminUser.findFirst({ where: { role: 'Super Admin' } })
    if (!me) me = await db.adminUser.findFirst({ orderBy: { createdAt: 'asc' } })
    if (!me) {
      return NextResponse.json({ error: 'No admin user found' }, { status: 404 })
    }

    const body = await req.json()
    const data: any = {}
    if (body.name !== undefined) data.name = body.name
    if (body.email !== undefined) data.email = body.email
    if (body.avatar !== undefined) data.avatar = body.avatar
    if (body.twoFA !== undefined) data.twoFA = body.twoFA

    const updated = await db.adminUser.update({ where: { id: me.id }, data })
    await db.auditLog.create({
      data: { action: 'profile.update', module: 'Settings', user: updated.email, details: 'Updated own profile' },
    })
    return NextResponse.json({ user: updated })
  } catch (e) {
    console.error('[me.put]', e)
    return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 })
  }
}
