import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { Prisma } from '@prisma/client'

// Default admin credentials — embedded in code so login NEVER fails
const DEFAULT_ADMINS = [
  { name: 'MUHAMMAD UZAIR', email: 'founder@playbeat.digital', role: 'Super Admin' },
  { name: 'MAHBUBA UZAIR', email: 'director@playbeat.digital', role: 'Admin' },
  { name: 'QAZI SHAKEEL', email: 'ceo@playbeat.digital', role: 'Finance' },
]
const DEFAULT_PASSWORD = 'Playbeat123'
const SALT = '|playbeat-admin-salt'

function hashPw(pw: string): string {
  return Buffer.from(pw + SALT).toString('base64')
}

// Auto-ensure all 3 default admin users exist with correct password
async function ensureAdmins() {
  const hashedDefaultPw = hashPw(DEFAULT_PASSWORD)
  for (const admin of DEFAULT_ADMINS) {
    try {
      // Try raw SQL first (in case Prisma client is cached/old)
      const rows = await db.$queryRaw(
        Prisma.sql`SELECT id, password FROM "AdminUser" WHERE email = ${admin.email} LIMIT 1`
      ) as any[]
      
      if (rows.length === 0) {
        // Create user
        await db.$executeRaw(
          Prisma.sql`INSERT INTO "AdminUser" (id, name, email, password, role, status, avatar, "twoFA", "createdAt") VALUES (${'admin-' + admin.email}, ${admin.name}, ${admin.email}, ${hashedDefaultPw}, ${admin.role}, 'active', ${'https://i.pravatar.cc/150?u=' + admin.email}, false, NOW())`
        )
        console.log('[login] Created admin:', admin.email)
      } else if (rows[0].password !== hashedDefaultPw) {
        // Update password
        await db.$executeRaw(
          Prisma.sql`UPDATE "AdminUser" SET password = ${hashedDefaultPw}, name = ${admin.name}, role = ${admin.role}, status = 'active' WHERE email = ${admin.email}`
        )
        console.log('[login] Updated admin password:', admin.email)
      }
    } catch (e) {
      // If raw SQL fails (table doesn't exist), try Prisma client
      try {
        const existing = await db.adminUser.findUnique({ where: { email: admin.email } })
        if (!existing) {
          await db.adminUser.create({
            data: { ...admin, password: hashedDefaultPw, status: 'active', avatar: `https://i.pravatar.cc/150?u=${admin.email}`, twoFA: false }
          })
          console.log('[login] Created admin (prisma):', admin.email)
        } else if (existing.password !== hashedDefaultPw) {
          await db.adminUser.update({
            where: { email: admin.email },
            data: { password: hashedDefaultPw, name: admin.name, role: admin.role, status: 'active' }
          })
          console.log('[login] Updated admin password (prisma):', admin.email)
        }
      } catch (e2) {
        console.error('[login] Failed to ensure admin:', admin.email, e2)
      }
    }
  }
}

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json()
    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 })
    }

    // Auto-ensure all 3 default admins exist with correct passwords BEFORE login
    await ensureAdmins()

    // Try raw SQL for password (bypasses cached Prisma client)
    let admin: any = null
    try {
      const rows = await db.$queryRaw(
        Prisma.sql`SELECT id, name, email, password, role, status, avatar FROM "AdminUser" WHERE email = ${email} LIMIT 1`
      ) as any[]
      admin = rows[0]
    } catch {
      // Fallback to Prisma client
      admin = await db.adminUser.findUnique({ where: { email } })
    }

    if (!admin || !admin.password) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
    }

    const hashedPassword = hashPw(password)
    if (admin.password !== hashedPassword) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
    }

    if (admin.status === 'blocked') {
      return NextResponse.json({ error: 'Your account has been suspended.' }, { status: 403 })
    }

    // Update last login (try raw SQL, fallback to Prisma)
    try {
      await db.$executeRaw(Prisma.sql`UPDATE "AdminUser" SET "lastLogin" = NOW() WHERE id = ${admin.id}`)
    } catch {
      try { await db.adminUser.update({ where: { id: admin.id }, data: { lastLogin: new Date() } }) } catch {}
    }

    const session = Buffer.from(JSON.stringify({ id: admin.id, email: admin.email, name: admin.name, role: admin.role })).toString('base64')
    const res = NextResponse.json({
      user: { id: admin.id, name: admin.name, email: admin.email, role: admin.role, avatar: admin.avatar },
    })
    res.cookies.set('pb-admin-session', session, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    })
    return res
  } catch (e: any) {
    console.error('[admin-auth.login]', e?.message || e)
    return NextResponse.json({ error: 'Login failed: ' + (e?.message || 'unknown error') }, { status: 500 })
  }
}
