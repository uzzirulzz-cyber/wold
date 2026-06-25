import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// ============================================================
// POST /api/checkout/subscription
// Creates a Stripe Checkout Session for recurring subscription billing
//
// Body: { customerEmail, successUrl?, cancelUrl? }
// Returns: { sessionId, sessionUrl } — redirect customer to sessionUrl
// ============================================================

export async function POST(req: NextRequest) {
  try {
    const { customerEmail, successUrl, cancelUrl } = await req.json()

    if (!customerEmail) {
      return NextResponse.json({ error: 'customerEmail is required' }, { status: 400 })
    }

    // Get Stripe config from DB
    const [secKeyRow, priceIdRow, acctRow] = await Promise.all([
      db.setting.findUnique({ where: { id: 'stripe.secretKey' } }),
      db.setting.findUnique({ where: { id: 'stripe.subscription.priceId' } }),
      db.setting.findUnique({ where: { id: 'stripe.accountId' } }),
    ])

    const secretKey = secKeyRow?.value || ''
    const priceId = priceIdRow?.value || ''
    const stripeAccountId = acctRow?.value || ''

    if (!secretKey) {
      return NextResponse.json({ error: 'Stripe not configured' }, { status: 500 })
    }
    if (!priceId) {
      return NextResponse.json({ error: 'Subscription price ID not configured' }, { status: 500 })
    }

    const origin = req.headers.get('origin') || 'https://playbeat.digital'
    const success = successUrl || `${origin}/?orderId=sub_${Date.now()}&status=success`
    const cancel = cancelUrl || `${origin}/`

    // Stripe Connect header
    const stripeHeaders: Record<string, string> = {
      'Authorization': `Bearer ${secretKey}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    }
    if (stripeAccountId) {
      stripeHeaders['Stripe-Account'] = stripeAccountId
    }

    // Create Stripe Checkout Session for subscription
    const sessionRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: stripeHeaders,
      body: new URLSearchParams({
        'mode': 'subscription',
        'customer_email': customerEmail,
        'line_items[0][price]': priceId,
        'line_items[0][quantity]': '1',
        'success_url': success,
        'cancel_url': cancel,
        'metadata[customerEmail]': customerEmail,
        'metadata[subscription]': 'true',
        'metadata[priceId]': priceId,
        ...(stripeAccountId ? { 'metadata[stripeAccountId]': stripeAccountId } : {}),
      }),
    })

    const sessionData = await sessionRes.json()

    if (!sessionRes.ok) {
      console.error('[checkout.subscription]', sessionData.error)
      return NextResponse.json({ error: sessionData.error?.message || 'Stripe error' }, { status: 500 })
    }

    return NextResponse.json({
      ok: true,
      sessionId: sessionData.id,
      sessionUrl: sessionData.url,
      priceId,
      mode: 'subscription',
    })
  } catch (e: any) {
    console.error('[checkout.subscription]', e)
    return NextResponse.json({ error: e?.message || 'Failed to create subscription checkout' }, { status: 500 })
  }
}
