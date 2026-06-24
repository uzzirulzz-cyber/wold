import { NextResponse } from 'next/server'

// POST /api/auth/logout — clear session cookie
export async function POST() {
  const res = NextResponse.json({ ok: true })
  res.cookies.delete('pb-session')
  return res
}
