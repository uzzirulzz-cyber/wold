import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET() {
  const users = await db.adminUser.findMany({ orderBy: { createdAt: 'desc' } })
  return NextResponse.json({ users })
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    if (!body.email || !body.name) {
      return NextResponse.json({ error: 'Name and email are required' }, { status: 400 })
    }
    const existing = await db.adminUser.findUnique({ where: { email: body.email } })
    if (existing) {
      return NextResponse.json({ error: 'A user with this email already exists' }, { status: 409 })
    }
    const user = await db.adminUser.create({
      data: {
        name: body.name,
        email: body.email,
        role: body.role || 'Support',
        status: body.status || 'active',
        avatar: body.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(body.name)}`,
        twoFA: !!body.twoFA,
      },
    })
    await db.auditLog.create({
      data: { action: 'user.create', module: 'Users', user: 'Admin', details: `Invited ${user.name} (${user.email}) as ${user.role}` },
    })
    return NextResponse.json({ user })
  } catch (e) {
    console.error('[admin-users.post]', e)
    return NextResponse.json({ error: 'Failed to create user' }, { status: 500 })
  }
}
