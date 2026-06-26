import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    const { productId, productName, duration, price, customerEmail } = await req.json()
    if (!productId || !price || !productName) return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })

    const [pkRow, skRow] = await Promise.all([
      db.setting.findUnique({ where: { id: 'stripe.publishableKey' } }),
      db.setting.findUnique({ where: { id: 'stripe.secretKey' } }),
    ])
    const publishableKey = pkRow?.value || ''
    const secretKey = skRow?.value || ''
    if (!secretKey) return NextResponse.json({ error: 'Stripe not configured. Visit /api/setup-payments' }, { status: 500 })

    const amount = Math.round(Number(price) * 100)
    const orderId = 'PB' + Date.now().toString(36).toUpperCase()
    const origin = req.headers.get('origin') || 'https://playbeat.digital'

    try {
      await db.order.create({ data: { orderNumber: orderId, customerName: customerEmail || 'Customer', customerEmail: customerEmail || '', status: 'pending', paymentStatus: 'unpaid', paymentMethod: 'stripe', subtotal: Number(price), tax: 0, discount: 0, shipping: 0, total: Number(price), currency: 'PKR', items: JSON.stringify([{ productId, productName, duration, qty: 1, total: Number(price) }]) } })
    } catch (e) { console.log('[checkout.stripe] Order create:', e instanceof Error ? e.message.slice(0, 80) : e) }

    const stripeRes = await fetch('https://api.stripe.com/v1/payment_intents', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${secretKey}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ 'amount': String(amount), 'currency': 'pkr', 'automatic_payment_methods[enabled]': 'true', 'description': `${productName} — ${duration} — Order ${orderId}`, 'metadata[orderId]': orderId, 'metadata[productId]': productId, 'metadata[duration]': duration, 'metadata[customerEmail]': customerEmail || '' }),
    })
    const stripeData = await stripeRes.json()
    if (!stripeRes.ok) { console.error('[checkout.stripe]', stripeData.error); return NextResponse.json({ error: stripeData.error?.message || 'Stripe error' }, { status: 500 }) }

    return NextResponse.json({ ok: true, orderId, session: { orderId, publishableKey, clientSecret: stripeData.client_secret, paymentIntentId: stripeData.id, amount: Number(price), currency: 'PKR' } })
  } catch (e: any) { console.error('[checkout.stripe]', e); return NextResponse.json({ error: e?.message || 'Failed' }, { status: 500 }) }
}

export async function PUT(req: NextRequest) {
  try {
    const { paymentIntentId } = await req.json()
    if (!paymentIntentId) return NextResponse.json({ error: 'Missing paymentIntentId' }, { status: 400 })
    const skRow = await db.setting.findUnique({ where: { id: 'stripe.secretKey' } })
    const secretKey = skRow?.value || ''
    if (!secretKey) return NextResponse.json({ error: 'Stripe not configured' }, { status: 500 })

    const stripeRes = await fetch(`https://api.stripe.com/v1/payment_intents/${paymentIntentId}`, { headers: { 'Authorization': `Bearer ${secretKey}` } })
    const stripeData = await stripeRes.json()
    if (!stripeRes.ok) return NextResponse.json({ error: 'Verification failed' }, { status: 500 })
    const verified = stripeData.status === 'succeeded'

    if (verified && stripeData.metadata?.orderId) {
      try {
        const order = await db.order.findFirst({ where: { orderNumber: stripeData.metadata.orderId } })
        if (order && order.paymentStatus !== 'paid') {
          await db.order.update({ where: { id: order.id }, data: { status: 'completed', paymentStatus: 'paid', paymentMethod: 'stripe', updatedAt: new Date() } })
          await db.payment.create({ data: { orderId: order.id, orderNumber: order.orderNumber, gateway: 'Stripe', method: 'card', amount: stripeData.amount / 100, currency: 'PKR', status: 'success', transactionId: paymentIntentId } })
          try { const items = JSON.parse(order.items || '[]') as any[]; for (const item of items) { const key = await db.licenseKey.findFirst({ where: { productId: item.productId, status: 'available' } }); if (key) await db.licenseKey.update({ where: { id: key.id }, data: { status: 'assigned', orderId: order.id } }) } } catch {}
        }
      } catch (e) { console.log('[checkout.stripe.verify]', e instanceof Error ? e.message.slice(0, 80) : e) }
    }
    return NextResponse.json({ ok: verified, verified, status: stripeData.status, orderId: stripeData.metadata?.orderId })
  } catch (e: any) { console.error('[checkout.stripe.verify]', e); return NextResponse.json({ error: 'Verification failed', verified: false }, { status: 500 }) }
}
