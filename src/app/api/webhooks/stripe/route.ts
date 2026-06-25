import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// ============================================================
// POST /api/webhooks/stripe
// Stripe payment webhook handler — receives events from Stripe
//
// Configure in Stripe Dashboard:
//   Webhook URL: https://playbeat.digital/api/webhooks/stripe
//   Events to send: payment_intent.succeeded, payment_intent.payment_failed
//
// Stripe sends the event in the request body as JSON.
// For production, verify the Stripe-Signature header using your webhook secret.
// ============================================================

export async function POST(req: NextRequest) {
  try {
    const body = await req.text()
    const signature = req.headers.get('stripe-signature') || ''

    let event: any
    try {
      event = JSON.parse(body)
    } catch {
      return NextResponse.json({ ok: false, error: 'Invalid JSON body' }, { status: 400 })
    }

    // Get Stripe webhook secret from DB settings
    const webhookSecretRow = await db.setting.findUnique({ where: { id: 'stripe.webhookSecret' } }).catch(() => null)
    const webhookSecret = webhookSecretRow?.value || ''

    // In production: verify the signature using Stripe SDK
    // For now, we trust the event if it has the right structure
    // (full signature verification requires the stripe SDK)
    if (webhookSecret && signature) {
      // TODO: verify signature with stripe.webhooks.constructEvent(body, signature, webhookSecret)
      // For now, log that we received a signed event
      console.log('[webhook.stripe] Received signed event')
    }

    const eventType = event.type || ''
    const dataObject = event.data?.object || {}

    console.log(`[webhook.stripe] Event: ${eventType}, PI: ${dataObject.id}`)

    // Handle payment_intent.succeeded
    if (eventType === 'payment_intent.succeeded') {
      const paymentIntent = dataObject
      const orderId = paymentIntent.metadata?.orderId || paymentIntent.metadata?.order_id || ''
      const productId = paymentIntent.metadata?.productId || ''
      const customerEmail = paymentIntent.metadata?.customerEmail || ''
      const amount = paymentIntent.amount_received / 100 // Stripe uses cents/paisa

      if (!orderId) {
        console.warn('[webhook.stripe] No orderId in payment intent metadata')
        return NextResponse.json({ ok: true, message: 'No orderId in metadata' })
      }

      // Find or create the order
      let order = await db.order.findFirst({ where: { orderNumber: orderId } }).catch(() => null)

      if (!order) {
        // Create order if it doesn't exist (from metadata)
        order = await db.order.create({
          data: {
            orderNumber: orderId,
            customerName: 'Stripe Customer',
            customerEmail: customerEmail || 'unknown@example.com',
            status: 'completed',
            paymentStatus: 'paid',
            paymentMethod: 'stripe',
            subtotal: amount,
            tax: 0,
            discount: 0,
            shipping: 0,
            total: amount,
            currency: 'PKR',
            items: JSON.stringify([{ productId, qty: 1, total: amount }]),
          },
        })
      } else {
        // Update existing order
        await db.order.update({
          where: { id: order.id },
          data: {
            status: 'completed',
            paymentStatus: 'paid',
            paymentMethod: 'stripe',
            updatedAt: new Date(),
          },
        })
      }

      // Create payment record
      await db.payment.create({
        data: {
          orderId: order.id,
          orderNumber: order.orderNumber,
          gateway: 'Stripe',
          method: 'card',
          amount: amount,
          currency: 'PKR',
          status: 'success',
          transactionId: paymentIntent.id,
        },
      })

      // Assign license keys
      await assignLicenseKeys(order)

      console.log(`[webhook.stripe] ✅ Payment succeeded for order ${orderId}`)

      return NextResponse.json({ ok: true, received: true, eventType, orderId })
    }

    // Handle payment_intent.payment_failed
    if (eventType === 'payment_intent.payment_failed') {
      const paymentIntent = dataObject
      const orderId = paymentIntent.metadata?.orderId || ''

      if (orderId) {
        const order = await db.order.findFirst({ where: { orderNumber: orderId } }).catch(() => null)
        if (order) {
          await db.order.update({
            where: { id: order.id },
            data: { status: 'failed', paymentStatus: 'unpaid', updatedAt: new Date() },
          })

          await db.payment.create({
            data: {
              orderId: order.id,
              orderNumber: order.orderNumber,
              gateway: 'Stripe',
              method: 'card',
              amount: (paymentIntent.amount || 0) / 100,
              currency: 'PKR',
              status: 'failed',
              transactionId: paymentIntent.id,
            },
          })
        }
      }

      console.log(`[webhook.stripe] ❌ Payment failed for order ${orderId}`)
      return NextResponse.json({ ok: true, received: true, eventType })
    }

    // Acknowledge other events
    return NextResponse.json({ ok: true, received: true, eventType })
  } catch (e: any) {
    console.error('[webhook.stripe]', e)
    return NextResponse.json({ ok: false, error: e?.message || 'Webhook failed' }, { status: 500 })
  }
}

// GET — webhook info
export async function GET() {
  return NextResponse.json({
    ok: true,
    endpoint: '/api/webhooks/stripe',
    methods: ['POST'],
    description: 'Stripe payment webhook handler',
    events: ['payment_intent.succeeded', 'payment_intent.payment_failed'],
    setup: 'Add this URL in Stripe Dashboard → Developers → Webhooks',
    url: 'https://playbeat.digital/api/webhooks/stripe',
  })
}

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
  } catch (e) {
    console.error('[webhook.stripe] License key assignment failed:', e)
  }
}
