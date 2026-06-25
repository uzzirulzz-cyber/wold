import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET /api/permissions → { permissions: { [role]: { [module]: { view, edit, delete } } } }
// PUT /api/permissions → save { permissions }

export const MODULES = ['Dashboard', 'Products', 'Orders', 'Customers', 'Payments', 'Inventory', 'Marketing', 'Reports', 'Users', 'Security', 'Settings']
export const ROLES = ['Super Admin', 'Admin', 'Manager', 'Support', 'Content Editor', 'Finance', 'Marketing']

export function defaultPermissions(): Record<string, Record<string, { view: boolean; edit: boolean; delete: boolean }>> {
  const perms: any = {}
  for (const role of ROLES) {
    perms[role] = {}
    for (const m of MODULES) {
      if (role === 'Super Admin') {
        perms[role][m] = { view: true, edit: true, delete: true }
      } else if (role === 'Admin') {
        perms[role][m] = { view: true, edit: true, delete: m !== 'Security' && m !== 'Users' }
      } else if (role === 'Manager') {
        perms[role][m] = {
          view: true,
          edit: ['Products', 'Orders', 'Customers', 'Marketing', 'Inventory'].includes(m),
          delete: ['Orders', 'Customers', 'Products'].includes(m),
        }
      } else if (role === 'Support') {
        perms[role][m] = {
          view: ['Dashboard', 'Orders', 'Customers', 'Reports'].includes(m),
          edit: ['Orders', 'Customers'].includes(m),
          delete: false,
        }
      } else if (role === 'Content Editor') {
        perms[role][m] = {
          view: ['Dashboard', 'Products', 'Orders', 'Reports'].includes(m),
          edit: ['Products', 'Marketing'].includes(m),
          delete: ['Products'].includes(m),
        }
      } else if (role === 'Finance') {
        perms[role][m] = {
          view: ['Dashboard', 'Orders', 'Payments', 'Reports', 'Customers'].includes(m),
          edit: ['Payments', 'Orders'].includes(m),
          delete: false,
        }
      } else if (role === 'Marketing') {
        perms[role][m] = {
          view: ['Dashboard', 'Products', 'Marketing', 'Reports', 'Customers'].includes(m),
          edit: ['Marketing', 'Products'].includes(m),
          delete: ['Marketing'].includes(m),
        }
      }
    }
  }
  return perms
}

export async function GET() {
  try {
    const row = await db.setting.findUnique({ where: { id: 'roles.permissions' } })
    let permissions: any = null
    if (row?.value) {
      try { permissions = JSON.parse(row.value) } catch { permissions = null }
    }
    if (!permissions) permissions = defaultPermissions()
    return NextResponse.json({ permissions, modules: MODULES, roles: ROLES })
  } catch (e) {
    console.error('[permissions.get]', e)
    return NextResponse.json({ error: 'Failed to load permissions' }, { status: 500 })
  }
}

export async function PUT(req: NextRequest) {
  try {
    const { permissions } = await req.json()
    if (!permissions || typeof permissions !== 'object') {
      return NextResponse.json({ error: 'permissions object required' }, { status: 400 })
    }
    // Force Super Admin to always have full access (cannot be locked out)
    if (permissions['Super Admin']) {
      for (const m of MODULES) {
        permissions['Super Admin'][m] = { view: true, edit: true, delete: true }
      }
    }
    await db.setting.upsert({
      where: { id: 'roles.permissions' },
      create: { id: 'roles.permissions', value: JSON.stringify(permissions) },
      update: { value: JSON.stringify(permissions) },
    })
    await db.auditLog.create({
      data: { action: 'permissions.update', module: 'Users', user: 'Admin', details: 'Updated role permissions matrix' },
    })
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('[permissions.put]', e)
    return NextResponse.json({ error: 'Failed to save permissions' }, { status: 500 })
  }
}
