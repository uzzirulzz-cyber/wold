import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const status = searchParams.get('status') || ''
  const productId = searchParams.get('productId') || ''
  const where: any = {}
  if (status) where.status = status
  if (productId) where.productId = productId
  const keys = await db.licenseKey.findMany({ where, orderBy: { createdAt: 'desc' }, take: 300 })
  return NextResponse.json({ keys })
}

// Generate license keys. Body: { productId, count, productName?, prefix? }
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { productId, count: countRaw } = body
    const count = Math.min(Math.max(Number(countRaw) || 1, 1), 500)

    // Resolve product name
    let productName = body.productName || 'Bulk Pool'
    if (productId && productId !== 'bulk') {
      try {
        const p = await db.product.findUnique({ where: { id: productId } })
        if (p) {
          productName = p.name
          // Mark product as having license keys
          if (!p.hasLicenseKeys) {
            await db.product.update({ where: { id: productId }, data: { hasLicenseKeys: true } })
          }
        }
      } catch {
        // keep default productName
      }
    }

    const prefix = (body.prefix || 'PB').toString().toUpperCase().slice(0, 6)
    const segments = 4
    const segLen = 4
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

    const created: any[] = []
    for (let i = 0; i < count; i++) {
      const segs: string[] = []
      for (let s = 0; s < segments; s++) {
        let seg = ''
        for (let c = 0; c < segLen; c++) seg += alphabet[Math.floor(Math.random() * alphabet.length)]
        segs.push(seg)
      }
      const key = `${prefix}-${segs.join('-')}`
      created.push({
        productId: productId || 'bulk',
        productName,
        key,
        status: 'available',
      })
    }

    await db.licenseKey.createMany({ data: created })

    return NextResponse.json({ ok: true, created: created.length })
  } catch (e: any) {
    console.error('[license-keys.POST]', e)
    return NextResponse.json({ error: e?.message || 'Failed to generate keys' }, { status: 500 })
  }
}
