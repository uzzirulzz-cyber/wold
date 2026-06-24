import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET /api/setup-admin — creates/updates the 3 admin users with correct passwords
// Visit this URL in your browser: https://your-app.vercel.app/api/setup-admin
export async function GET() {
  try {
    const hash = (pw: string) => Buffer.from(pw + '|playbeat-admin-salt').toString('base64')
    const defaultPw = hash('adminadmin')

    const admins = [
      { name: 'MUHAMMAD UZAIR', email: 'crdbixx@gmail.com', role: 'Super Admin', avatar: 'https://i.pravatar.cc/150?u=crdbixx' },
      { name: 'MAHBUBA UZAIR', email: 'mahbubauzair@gmail.com', role: 'Admin', avatar: 'https://i.pravatar.cc/150?u=mahbuba' },
      { name: 'QAZI SHAKEEL', email: 'aqazishakeel@gmail.com', role: 'Finance', avatar: 'https://i.pravatar.cc/150?u=qazishakeel' },
    ]

    const results: string[] = []

    for (const a of admins) {
      const existing = await db.adminUser.findUnique({ where: { email: a.email } })
      if (existing) {
        await db.adminUser.update({
          where: { email: a.email },
          data: { name: a.name, role: a.role, password: defaultPw, status: 'active' },
        })
        results.push(`Updated: ${a.name} (${a.email}) → ${a.role}`)
      } else {
        await db.adminUser.create({
          data: { ...a, password: defaultPw, status: 'active', twoFA: false },
        })
        results.push(`Created: ${a.name} (${a.email}) → ${a.role}`)
      }
    }

    return NextResponse.json({
      ok: true,
      message: 'Admin users created/updated successfully!',
      results,
      credentials: [
        { role: 'Super Admin', email: 'crdbixx@gmail.com', password: 'adminadmin' },
        { role: 'Admin', email: 'mahbubauzair@gmail.com', password: 'adminadmin' },
        { role: 'Finance', email: 'aqazishakeel@gmail.com', password: 'adminadmin' },
      ],
    })
  } catch (e: any) {
    console.error('[setup-admin]', e)
    return NextResponse.json({ error: 'Setup failed: ' + (e?.message || 'unknown') }, { status: 500 })
  }
}
