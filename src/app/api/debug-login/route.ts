import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET /api/debug-login?email=crdbixx@gmail.com&password=adminadmin
// Uses RAW SQL to bypass Prisma Client cache — shows the REAL password stored in DB
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const email = searchParams.get('email') || 'crdbixx@gmail.com'
  const password = searchParams.get('password') || 'adminadmin'

  try {
    // RAW SQL — directly queries password column
    const rows = await db.$queryRaw`
      SELECT id, name, email, password, role, status
      FROM "AdminUser"
      WHERE email = ${email}
      LIMIT 1
    ` as any[]

    const admin = rows[0]

    if (!admin) {
      return NextResponse.json({
        ok: false,
        error: 'User not found in database',
        email,
        hint: 'Visit /api/setup-admin to create the admin users.',
      })
    }

    const expectedHash = Buffer.from(password + '|playbeat-admin-salt').toString('base64')
    const storedHash = admin.password || ''
    const hashesMatch = storedHash === expectedHash

    return NextResponse.json({
      ok: hashesMatch,
      email: admin.email,
      name: admin.name,
      role: admin.role,
      status: admin.status,
      hasPassword: !!admin.password,
      storedHash: storedHash,
      expectedHash: expectedHash,
      hashesMatch,
      loginWillWork: hashesMatch && admin.status === 'active',
      fix: !hashesMatch
        ? `Run this SQL in Neon:\nUPDATE "AdminUser" SET password = '${expectedHash}' WHERE email = '${email}';`
        : 'Password is correct. Login should work now.',
    })
  } catch (e: any) {
    return NextResponse.json({
      ok: false,
      error: e?.message || 'Database error',
      hint: 'Cannot connect to database. Check DATABASE_URL env var on Vercel.',
    })
  }
}
