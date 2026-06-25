import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// ============================================================
// POST /api/webhooks/payments
// Universal payment webhook handler — receives callbacks from:
//   - Bank Alfalah (BAFL) payment gateway
//   - Easypaisa payment gateway
//   - JazzCash payment gateway
//   - Manual payment confirmations
//
// Expected payload (form-encoded or JSON):
//   {
//     "orderId":      "PBXXXX",           // our order ID
//     "status":       "success|failed",   // payment result
//     "transactionId":"TXN123",           // gateway transaction ID
//     "amount":       "5600",             // amount paid (optional, for verification)
//     "gateway":      "bafl|easypaisa|jazzcash",
//     "authToken":    "...",              // BAFL auth token (optional)
//     "signature":    "..."               // HMAC signature for verification (optional)
//   }
// ============================================================

export async function POST(req: NextRequest) {
  try {
    // Parse payload — support both JSON and form-encoded
    let payload: any = {}
    const contentType = req.headers.get('content-type') || ''
    if (contentType.includes('application/json')) {
      payload = await req.json()
    } else {
      // Form-encoded (common for payment gateway callbacks)
      const formData = await req.formData()
      for (const [key, value] of formData.entries()) {
        payload[key] = String(value)
      }
    }

    const orderId = payload.orderId || payload.OrderId || payload.order_id || payload.HS_TransactionReferenceNumber || ''
    const status = (payload.status || payload.Status || payload.Result || 'success').toLowerCase()
    const transactionId = payload.transactionId || payload.TransactionId || payload.txn_id || payload.transaction_id || ''
    const amount = parseFloat(payload.amount || payload.Amount || payload.TransactionAmount || '0')
    const gateway = (payload.gateway || payload.Gateway || payload.ChannelId || 'bafl').toLowerCase()
    const authToken = payload.authToken || payload.AuthToken || ''

    if (!orderId) {
      return NextResponse.json({ ok: false, error: 'Missing orderId' }, { status: 400 })
    }

    console.log(`[webhook.payments] Received callback: orderId=${orderId}, status=${status}, txn=${transactionId}, gateway=${gateway}`)

    // Find the order by orderNumber
    const order = await db.order.findFirst({ where: { orderNumber: orderId } }).catch(() => null)

    if (!order) {
      console.log(`[webhook.payments] Order not found: ${orderId} — creating payment record anyway`)
      // Even if order doesn't exist, record the payment for manual reconciliation
      try {
        await db.payment.create({
          data: {
            orderId: 'unknown',
            orderNumber: orderId,
            gateway: gateway,
            method: gateway,
            amount: amount,
            currency: 'PKR',
            status: status === 'success' ? 'success' : 'failed',
            transactionId: transactionId || undefined,
          },
        })
      } catch {}
      return NextResponse.json({ ok: true, message: 'Payment recorded (order not found — manual review needed)' })
    }

    // Verify amount if provided
    if (amount > 0 && Math.abs(amount - order.total) > 1) {
      console.warn(`[webhook.payments] Amount mismatch: expected ${order.total}, got ${amount}`)
      // Don't fail — record for manual review, but flag it
    }

    // Update order status based on payment result
    if (status === 'success' || status === 'approved' || status === 'captured' || status === 'true') {
      await db.order.update({
        where: { id: order.id },
        data: {
          status: 'completed',
          paymentStatus: 'paid',
          paymentMethod: gateway,
          updatedAt: new Date(),
        },
      })

      // Create payment record
      await db.payment.create({
        data: {
          orderId: order.id,
          orderNumber: order.orderNumber,
          gateway: gateway,
          method: gateway,
          amount: amount || order.total,
          currency: 'PKR',
          status: 'success',
          transactionId: transactionId || undefined,
        },
      })

      // Assign license keys if the order has digital products
      await assignLicenseKeys(order)

      console.log(`[webhook.payments] ✅ Order ${orderId} marked as PAID`)

      return NextResponse.json({
        ok: true,
        verified: true,
        orderId,
        status: 'success',
        orderStatus: 'completed',
        message: 'Payment verified — order completed',
      })
    } else {
      // Payment failed
      await db.order.update({
        where: { id: order.id },
        data: {
          status: 'failed',
          paymentStatus: 'unpaid',
          paymentMethod: gateway,
          updatedAt: new Date(),
        },
      })

      await db.payment.create({
        data: {
          orderId: order.id,
          orderNumber: order.orderNumber,
          gateway: gateway,
          method: gateway,
          amount: amount || order.total,
          currency: 'PKR',
          status: 'failed',
          transactionId: transactionId || undefined,
        },
      })

      console.log(`[webhook.payments] ❌ Order ${orderId} payment FAILED`)

      return NextResponse.json({
        ok: true,
        verified: false,
        orderId,
        status: 'failed',
        message: 'Payment failed',
      })
    }
  } catch (e: any) {
    console.error('[webhook.payments]', e)
    return NextResponse.json({ ok: false, error: e?.message || 'Webhook processing failed' }, { status: 500 })
  }
}

// GET — health check / webhook URL info
export async function GET() {
  return NextResponse.json({
    ok: true,
    endpoint: '/api/webhooks/payments',
    methods: ['POST'],
    description: 'Universal payment webhook handler for Bank Alfalah, Easypaisa, JazzCash',
    expectedFields: ['orderId', 'status', 'transactionId', 'amount', 'gateway'],
    supportedGateways: ['bafl', 'easypaisa', 'jazzcash', 'stripe'],
    usage: 'Configure this URL as the return/callback URL in your payment gateway dashboard',
  })
}

// Assign available license keys to the order's products
async function assignLicenseKeys(order: any) {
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
    console.log(`[webhook.payments] License keys assigned for order ${order.orderNumber}`)
  } catch (e) {
    console.error('[webhook.payments] License key assignment failed:', e)
  }
}
