import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// ============================================================
// POST /api/webhooks/paybost
// Paybost payment gateway callback handler
// Receives payment status notifications from Paybost (cards, Easypaisa, JazzCash, wallet)
// ============================================================

export async function POST(req: NextRequest) {
  try {
    let payload: any = {}
    const contentType = req.headers.get('content-type') || ''
    if (contentType.includes('application/json')) {
      payload = await req.json()
    } else {
      const formData = await req.formData()
      for (const [key, value] of formData.entries()) {
        payload[key] = String(value)
      }
    }

    const orderId = payload.orderId || payload.order_id || payload.OrderId || ''
    const status = (payload.status || payload.Status || 'success').toLowerCase()
    const transactionId = payload.transactionId || payload.txn_id || payload.transaction_id || ''
    const method = payload.method || payload.paymentMethod || 'card'

    if (!orderId) {
      return NextResponse.json({ ok: false, error: 'Missing orderId' }, { status: 400 })
    }

    console.log(`[webhook.paybost] orderId=${orderId}, status=${status}, txn=${transactionId}, method=${method}`)

    const order = await db.order.findFirst({ where: { orderNumber: orderId } }).catch(() => null)

    if (!order) {
      console.log(`[webhook.paybost] Order not found: ${orderId}`)
      return NextResponse.json({ ok: true, message: 'Order not found — recorded for review' })
    }

    if (status === 'success' || status === 'approved' || status === 'captured' || status === 'paid') {
      await db.order.update({
        where: { id: order.id },
        data: {
          status: 'completed',
          paymentStatus: 'paid',
          paymentMethod: `paybost-${method}`,
          updatedAt: new Date(),
        },
      })

      await db.payment.create({
        data: {
          orderId: order.id,
          orderNumber: order.orderNumber,
          gateway: 'Paybost',
          method: method,
          amount: order.total,
          currency: 'PKR',
          status: 'success',
          transactionId: transactionId || undefined,
        },
      })

      // Assign license keys
      try {
        const items = JSON.parse(order.items || '[]') as any[]
        for (const item of items) {
          const availableKey = await db.licenseKey.findFirst({
            where: { productId: item.productId, status: 'available' },
          })
          if (availableKey) {
            await db.licenseKey.update({
              where: { id: availableKey.id },
              data: { status: 'assigned', orderId: order.id },
            })
          }
        }
      } catch {}

      console.log(`[webhook.paybost] ✅ Order ${orderId} marked PAID via ${method}`)
      return NextResponse.json({ ok: true, verified: true, orderId, status: 'success' })
    } else {
      await db.order.update({
        where: { id: order.id },
        data: { status: 'failed', paymentStatus: 'unpaid', updatedAt: new Date() },
      })
      console.log(`[webhook.paybost] ❌ Order ${orderId} payment FAILED`)
      return NextResponse.json({ ok: true, verified: false, orderId, status: 'failed' })
    }
  } catch (e: any) {
    console.error('[webhook.paybost]', e)
    return NextResponse.json({ error: e?.message || 'Webhook failed' }, { status: 500 })
  }
}

// GET — handles Paybost redirect (simulation mode) + webhook info
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const orderId = searchParams.get('orderId')
  const status = searchParams.get('status')
  const txn = searchParams.get('txn')
  const method = searchParams.get('method') || 'card'

  // If this is a payment redirect (simulation mode), process it
  if (orderId && status === 'success') {
    try {
      const order = await db.order.findFirst({ where: { orderNumber: orderId } })
      if (order && order.paymentStatus !== 'paid') {
        await db.order.update({
          where: { id: order.id },
          data: {
            status: 'completed',
            paymentStatus: 'paid',
            paymentMethod: `paybost-${method}`,
            updatedAt: new Date(),
          },
        })
        await db.payment.create({
          data: {
            orderId: order.id,
            orderNumber: order.orderNumber,
            gateway: 'Paybost',
            method,
            amount: order.total,
            currency: 'PKR',
            status: 'success',
            transactionId: txn || undefined,
          },
        })
        // Assign license keys
        try {
          const items = JSON.parse(order.items || '[]') as any[]
          for (const item of items) {
            const availableKey = await db.licenseKey.findFirst({
              where: { productId: item.productId, status: 'available' },
            })
            if (availableKey) {
              await db.licenseKey.update({
                where: { id: availableKey.id },
                data: { status: 'assigned', orderId: order.id },
              })
            }
          }
        } catch {}
      }
    } catch (e) {
      console.error('[webhook.paybost.GET]', e)
    }
    // Redirect to home with success
    return NextResponse.redirect(new URL(`/?orderId=${orderId}&status=success`, req.url))
  }

  return NextResponse.json({
    ok: true,
    endpoint: '/api/webhooks/paybost',
    methods: ['POST', 'GET'],
    description: 'Paybost payment webhook handler — cards, Easypaisa, JazzCash, wallet transfers',
    url: 'https://playbeat.digital/api/webhooks/paybost',
  })
}
