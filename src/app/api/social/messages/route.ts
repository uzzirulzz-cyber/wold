import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET /api/social/messages?accountId=xxx — list messages for an account
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const accountId = searchParams.get('accountId') || ''
  try {
    const where: any = {}
    if (accountId) where.accountId = accountId
    const messages = await db.socialMessage.findMany({ where, orderBy: { createdAt: 'desc' }, take: 100 })
    return NextResponse.json({ messages })
  } catch (e) {
    return NextResponse.json({ messages: [], error: 'Table not ready' })
  }
}

// POST /api/social/messages — send a message (stores it; actual sending requires platform API)
export async function POST(req: NextRequest) {
  try {
    const { accountId, platform, recipientId, recipientName, content } = await req.json()
    const message = await db.socialMessage.create({
      data: {
        accountId,
        platform,
        direction: 'outgoing',
        recipientId: recipientId || null,
        senderName: recipientName || null,
        content,
        status: 'sent',
      },
    })
    return NextResponse.json({ message, note: 'Message stored. Connect platform API to send automatically.' })
  } catch (e) {
    return NextResponse.json({ error: 'Failed to send message' }, { status: 500 })
  }
}
