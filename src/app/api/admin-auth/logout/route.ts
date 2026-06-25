import { NextResponse } from 'next/server'

// POST /api/admin-auth/logout — clear admin session cookie
export async function POST() {
  const res = NextResponse.json({ ok: true })
  res.cookies.delete('pb-admin-session')
  return res
}
