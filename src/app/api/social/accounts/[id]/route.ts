import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  try {
    const body = await req.json()
    const data: any = {}
    if (body.username !== undefined) data.username = body.username
    if (body.password !== undefined) data.password = body.password
    if (body.token !== undefined) data.token = body.token
    if (body.phoneNumber !== undefined) data.phoneNumber = body.phoneNumber
    if (body.status !== undefined) data.status = body.status
    if (body.autoReply !== undefined) data.autoReply = body.autoReply
    if (body.label !== undefined) data.label = body.label
    if (body.status === 'connected') data.lastSync = new Date()
    const account = await db.socialAccount.update({ where: { id }, data })
    return NextResponse.json({ account })
  } catch (e) {
    return NextResponse.json({ error: 'Failed to update' }, { status: 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  try {
    await db.socialMessage.deleteMany({ where: { accountId: id } })
    await db.socialAccount.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (e) {
    return NextResponse.json({ error: 'Failed to delete' }, { status: 500 })
  }
}
