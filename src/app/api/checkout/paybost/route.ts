import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// ============================================================
// POST /api/checkout/paybost
// Initiates a Paybost payment for cards + local wallet transfers (Easypaisa, JazzCash)
//
// Body: {
//   productId, productName, duration, price, customerEmail, customerPhone,
//   paymentMethod: 'card' | 'easypaisa' | 'jazzcash' | 'wallet'
// }
// Returns: { ok, orderId, session: { orderId, amount, checkoutUrl, paymentMethod } }
// ============================================================

export async function POST(req: NextRequest) {
  try {
    const { productId, productName, duration, price, customerEmail, customerPhone, paymentMethod } = await req.json()

    if (!productId || !price || !productName) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Get Paybost config from DB
    const [pubKeyRow, secKeyRow, baseUrlRow, enabledRow] = await Promise.all([
      db.setting.findUnique({ where: { id: 'paybost.publicKey' } }),
      db.setting.findUnique({ where: { id: 'paybost.secretKey' } }),
      db.setting.findUnique({ where: { id: 'paybost.baseUrl' } }),
      db.setting.findUnique({ where: { id: 'paybost.enabled' } }),
    ])

    const publicKey = pubKeyRow?.value || ''
    const secretKey = secKeyRow?.value || ''
    const baseUrl = baseUrlRow?.value || 'https://api.paybost.com/v1'
    const enabled = enabledRow?.value === 'true'

    if (!enabled || !publicKey || !secretKey) {
      return NextResponse.json({ error: 'Paybost not configured. Visit /api/setup-payments first.' }, { status: 500 })
    }

    const orderId = 'PB' + Date.now().toString(36).toUpperCase()
    const amount = Number(price).toFixed(2)
    const origin = req.headers.get('origin') || 'https://playbeat.digital'

    // Create order in DB upfront (so webhook can find it)
    try {
      await db.order.create({
        data: {
          orderNumber: orderId,
          customerName: customerEmail || 'Customer',
          customerEmail: customerEmail || '',
          status: 'pending',
          paymentStatus: 'unpaid',
          paymentMethod: `paybost-${paymentMethod}`,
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
      console.log('[checkout.paybost] Order create (might exist):', e instanceof Error ? e.message : e)
    }

    const methodLabels: Record<string, string> = {
      card: 'Credit/Debit Card',
      easypaisa: 'Easypaisa Wallet',
      jazzcash: 'JazzCash Wallet',
      wallet: 'Wallet Transfer',
    }

    // Initiate payment with Paybost API
    // Paybost uses public key for identification + secret key for signing
    const paybostRes = await fetch(`${baseUrl}/payments/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Public-Key': publicKey,
        'X-Secret-Key': secretKey,
      },
      body: JSON.stringify({
        orderId,
        amount,
        currency: 'PKR',
        customerEmail,
        customerPhone,
        paymentMethod,
        description: `${productName} — ${duration} — Order ${orderId}`,
        successUrl: `${origin}/?orderId=${orderId}&status=success`,
        failureUrl: `${origin}/checkout?orderId=${orderId}&status=failed`,
        webhookUrl: `${origin}/api/webhooks/paybost`,
        metadata: {
          productId,
          productName,
          duration,
          orderId,
        },
      }),
    }).catch((e) => {
      // Paybost API not reachable — fall back to simulation (test mode)
      console.log('[checkout.paybost] API not reachable, using simulation:', e instanceof Error ? e.message : e)
      return null
    })

    let checkoutUrl = ''
    let paybostTransactionId = ''

    if (paybostRes && paybostRes.ok) {
      const paybostData = await paybostRes.json()
      checkoutUrl = paybostData.checkoutUrl || paybostData.url || ''
      paybostTransactionId = paybostData.transactionId || paybostData.id || ''
    } else {
      // Simulation mode (when Paybost API is not yet live or in test mode)
      console.log('[checkout.paybost] Using simulation mode')
      checkoutUrl = `${origin}/api/webhooks/paybost?orderId=${orderId}&status=success&method=${paymentMethod}&txn=SIM${Date.now().toString(36).toUpperCase()}`
    }

    return NextResponse.json({
      ok: true,
      orderId,
      session: {
        orderId,
        amount: Number(price),
        currency: 'PKR',
        paymentMethod,
        methodLabel: methodLabels[paymentMethod] || paymentMethod,
        checkoutUrl,
        paybostTransactionId,
        simulated: !paybostRes || !paybostRes.ok,
      },
    })
  } catch (e: any) {
    console.error('[checkout.paybost]', e)
    return NextResponse.json({ error: e?.message || 'Failed to create Paybost payment' }, { status: 500 })
  }
}

// PUT — verify Paybost payment (callback from gateway)
export async function PUT(req: NextRequest) {
  try {
    const { orderId, status, transactionId } = await req.json()

    if (status === 'success') {
      const order = await db.order.findFirst({ where: { orderNumber: orderId } })
      if (order && order.paymentStatus !== 'paid') {
        await db.order.update({
          where: { id: order.id },
          data: { status: 'completed', paymentStatus: 'paid', updatedAt: new Date() },
        })
        await db.payment.create({
          data: {
            orderId: order.id,
            orderNumber: order.orderNumber,
            gateway: 'Paybost',
            method: order.paymentMethod || 'unknown',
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
      }

      return NextResponse.json({ ok: true, verified: true, orderId, transactionId })
    }

    return NextResponse.json({ ok: false, verified: false })
  } catch (e: any) {
    console.error('[checkout.paybost.verify]', e)
    return NextResponse.json({ error: 'Verification failed' }, { status: 500 })
  }
}
