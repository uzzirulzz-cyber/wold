import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET /api/social/accounts — list all social accounts
export async function GET() {
  try {
    const accounts = await db.socialAccount.findMany({ orderBy: { createdAt: 'asc' } })
    return NextResponse.json({ accounts })
  } catch (e) {
    console.error('[social.accounts.get]', e)
    return NextResponse.json({ accounts: [], error: 'Table not ready' })
  }
}

// POST /api/social/accounts — create or update a social account
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const account = await db.socialAccount.create({
      data: {
        platform: body.platform,
        label: body.label,
        username: body.username || null,
        password: body.password || null,
        token: body.token || null,
        phoneNumber: body.phoneNumber || null,
        accountId: body.accountId || null,
        status: body.status || 'disconnected',
        autoReply: body.autoReply || null,
      },
    })
    await db.auditLog.create({ data: { action: 'social.connect', module: 'Social', user: 'Admin', details: `Connected ${body.platform}: ${body.label}` } })
    return NextResponse.json({ account })
  } catch (e) {
    console.error('[social.accounts.post]', e)
    return NextResponse.json({ error: 'Failed to create account' }, { status: 500 })
  }
}
