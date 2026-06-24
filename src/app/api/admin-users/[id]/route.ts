import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  try {
    const body = await req.json()
    const data: any = {}
    if (body.name !== undefined) data.name = body.name
    if (body.email !== undefined) data.email = body.email
    if (body.role !== undefined) data.role = body.role
    if (body.status !== undefined) data.status = body.status
    if (body.twoFA !== undefined) data.twoFA = body.twoFA
    if (body.avatar !== undefined) data.avatar = body.avatar
    if (body.lastLogin !== undefined) data.lastLogin = body.lastLogin

    const user = await db.adminUser.update({ where: { id }, data })
    await db.auditLog.create({
      data: { action: 'user.update', module: 'Users', user: 'Admin', details: `Updated admin user ${user.email}` },
    })
    return NextResponse.json({ user })
  } catch (e) {
    console.error('[admin-users.put]', e)
    return NextResponse.json({ error: 'Failed to update user' }, { status: 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  try {
    const user = await db.adminUser.delete({ where: { id } })
    await db.auditLog.create({
      data: { action: 'user.delete', module: 'Users', user: 'Admin', details: `Deleted admin user ${user.email}` },
    })
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('[admin-users.delete]', e)
    return NextResponse.json({ error: 'Failed to delete user' }, { status: 500 })
  }
}
