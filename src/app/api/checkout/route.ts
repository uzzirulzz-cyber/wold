import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// POST /api/checkout — create a Stripe Payment Intent
export async function POST(req: NextRequest) {
  try {
    const { productId, duration, price, productName, customerEmail } = await req.json()
    if (!productId || !price || !duration) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Get Stripe secret key + Connect account ID from DB (server-side only)
    const secKeyRow = await db.setting.findUnique({ where: { id: 'stripe.secretKey' } })
    const pubKeyRow = await db.setting.findUnique({ where: { id: 'stripe.publishableKey' } })
    const acctRow = await db.setting.findUnique({ where: { id: 'stripe.accountId' } })

    const secretKey = secKeyRow?.value || ''
    const publishableKey = pubKeyRow?.value || ''
    const stripeAccountId = acctRow?.value || '' // Stripe Connect account ID (acct_xxx)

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
    // For Stripe Connect: add Stripe-Account header so payment is routed to connected account
    const stripeHeaders: Record<string, string> = {
      'Authorization': `Bearer ${secretKey}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    }
    if (stripeAccountId) {
      stripeHeaders['Stripe-Account'] = stripeAccountId
    }

    const stripeRes = await fetch('https://api.stripe.com/v1/payment_intents', {
      method: 'POST',
      headers: stripeHeaders,
      body: new URLSearchParams({
        'amount': String(amount),
        'currency': 'pkr',
        'automatic_payment_methods[enabled]': 'true',
        'description': `${productName} — ${duration} — Order ${orderId}`,
        'metadata[orderId]': orderId,
        'metadata[productId]': productId,
        'metadata[duration]': duration,
        'metadata[customerEmail]': customerEmail || '',
        ...(stripeAccountId ? { 'metadata[stripeAccountId]': stripeAccountId } : {}),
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
        stripeAccountId, // Stripe Connect account ID (for Stripe.js)
        clientSecret: stripeData.client_secret,
        paymentIntentId: stripeData.id,
        connectEnabled: Boolean(stripeAccountId),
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

    // Prefer restricted key for verification (least privilege), fall back to secret key
    const rkRow = await db.setting.findUnique({ where: { id: 'stripe.restrictedKey' } })
    const skRow = await db.setting.findUnique({ where: { id: 'stripe.secretKey' } })
    const acctRow = await db.setting.findUnique({ where: { id: 'stripe.accountId' } })
    const apiKey = rkRow?.value || skRow?.value || ''
    const stripeAccountId = acctRow?.value || ''

    if (!apiKey) return NextResponse.json({ error: 'Stripe not configured' }, { status: 500 })

    // Retrieve payment intent from Stripe (with Connect account header if configured)
    const verifyHeaders: Record<string, string> = {
      'Authorization': `Bearer ${apiKey}`,
    }
    if (stripeAccountId) verifyHeaders['Stripe-Account'] = stripeAccountId

    const stripeRes = await fetch(`https://api.stripe.com/v1/payment_intents/${paymentIntentId}`, {
      headers: verifyHeaders,
    })

    const stripeData = await stripeRes.json()

    if (!stripeRes.ok) {
      return NextResponse.json({ error: 'Verification failed' }, { status: 500 })
    }

    const verified = stripeData.status === 'succeeded'

    // If verified, update the order in DB
    if (verified && stripeData.metadata?.orderId) {
      try {
        const order = await db.order.findFirst({ where: { orderNumber: stripeData.metadata.orderId } })
        if (order && order.paymentStatus !== 'paid') {
          await db.order.update({
            where: { id: order.id },
            data: { status: 'completed', paymentStatus: 'paid', paymentMethod: 'stripe', updatedAt: new Date() },
          })
          await db.payment.create({
            data: {
              orderId: order.id,
              orderNumber: order.orderNumber,
              gateway: 'Stripe',
              method: 'card',
              amount: stripeData.amount / 100,
              currency: 'PKR',
              status: 'success',
              transactionId: paymentIntentId,
            },
          })
        }
      } catch (e) {
        console.log('[checkout.verify] Order update (might exist):', e instanceof Error ? e.message : e)
      }
    }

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
