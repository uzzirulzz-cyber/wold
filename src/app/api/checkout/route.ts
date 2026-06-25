import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// POST /api/checkout — create a Stripe Payment Intent
export async function POST(req: NextRequest) {
  try {
    const { productId, duration, price, productName, customerEmail } = await req.json()
    if (!productId || !price || !duration) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Get Stripe secret key from DB (server-side only)
    const secKeyRow = await db.setting.findUnique({ where: { id: 'stripe.secretKey' } })
    const pubKeyRow = await db.setting.findUnique({ where: { id: 'stripe.publishableKey' } })

    const secretKey = secKeyRow?.value || ''
    const publishableKey = pubKeyRow?.value || ''

    if (!secretKey) {
      return NextResponse.json({ error: 'Stripe not configured' }, { status: 500 })
    }

    const amount = Math.round(Number(price) * 100) // Stripe uses cents/paisa
    const orderId = 'PB' + Date.now().toString(36).toUpperCase()

    // Create order in DB upfront (so webhook can find it when Stripe calls back)
    try {
      await db.order.create({
        data: {
          orderNumber: orderId,
          customerName: customerEmail || 'Stripe Customer',
          customerEmail: customerEmail || '',
          status: 'pending',
          paymentStatus: 'unpaid',
          paymentMethod: 'stripe',
          subtotal: Number(price),
          tax: 0,
          discount: 0,
          shipping: 0,
          total: Number(price),
          currency: 'PKR',
          items: JSON.stringify([{ productId, productName, duration, qty: 1, total: Number(price) }]),
        },
      })
    } catch (e) {
      console.log('[checkout.stripe] Order create (might exist):', e instanceof Error ? e.message : e)
    }

    // Create Stripe Payment Intent via API
    const stripeRes = await fetch('https://api.stripe.com/v1/payment_intents', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${secretKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        'amount': String(amount),
        'currency': 'pkr',
        'automatic_payment_methods[enabled]': 'true',
        'description': `${productName} — ${duration} — Order ${orderId}`,
        'metadata[orderId]': orderId,
        'metadata[productId]': productId,
        'metadata[duration]': duration,
        'metadata[customerEmail]': customerEmail || '',
      }),
    })

    const stripeData = await stripeRes.json()

    if (!stripeRes.ok) {
      console.error('[checkout.stripe]', stripeData.error)
      return NextResponse.json({ error: stripeData.error?.message || 'Stripe error' }, { status: 500 })
    }

    return NextResponse.json({
      ok: true,
      session: {
        orderId,
        productId,
        productName,
        duration,
        amount: Number(price),
        currency: 'PKR',
        publishableKey,
        clientSecret: stripeData.client_secret,
        paymentIntentId: stripeData.id,
        timestamp: new Date().toISOString(),
      },
    })
  } catch (e) {
    console.error('[checkout]', e)
    return NextResponse.json({ error: 'Failed to create checkout' }, { status: 500 })
  }
}

// PUT /api/checkout — verify payment status
export async function PUT(req: NextRequest) {
  try {
    const { paymentIntentId } = await req.json()

    const secKeyRow = await db.setting.findUnique({ where: { id: 'stripe.secretKey' } })
    if (!secKeyRow?.value) return NextResponse.json({ error: 'Stripe not configured' }, { status: 500 })

    // Retrieve payment intent from Stripe
    const stripeRes = await fetch(`https://api.stripe.com/v1/payment_intents/${paymentIntentId}`, {
      headers: { 'Authorization': `Bearer ${secKeyRow.value}` },
    })

    const stripeData = await stripeRes.json()

    if (!stripeRes.ok) {
      return NextResponse.json({ error: 'Verification failed' }, { status: 500 })
    }

    const verified = stripeData.status === 'succeeded'

    return NextResponse.json({
      ok: verified,
      verified,
      status: stripeData.status,
      paymentIntentId,
      orderId: stripeData.metadata?.orderId,
      amount: stripeData.amount ? stripeData.amount / 100 : 0,
    })
  } catch (e) {
    console.error('[checkout.verify]', e)
    return NextResponse.json({ error: 'Verification failed' }, { status: 500 })
  }
}
