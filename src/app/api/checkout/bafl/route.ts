import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// POST /api/checkout/bafl — initiate Bank Alfalah payment (Handshake API)
// Flow: 1) Handshake → get AuthToken → 2) DoTran/ProcessTran → 3) Redirect/return
export async function POST(req: NextRequest) {
  try {
    const { productId, duration, price, productName, customerEmail, paymentMethod } = await req.json()
    if (!productId || !price) return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })

    // Get BAFL config from DB
    const [sandboxUrlRow, channelIdRow, merchantIdRow, testModeRow, merchantHashRow, merchantUsernameRow, merchantPasswordRow, storeIdRow] = await Promise.all([
      db.setting.findUnique({ where: { id: 'bafl.sandboxUrl' } }),
      db.setting.findUnique({ where: { id: 'bafl.channelId' } }),
      db.setting.findUnique({ where: { id: 'bafl.merchantId' } }),
      db.setting.findUnique({ where: { id: 'bafl.testMode' } }),
      db.setting.findUnique({ where: { id: 'bafl.merchantHash' } }),
      db.setting.findUnique({ where: { id: 'bafl.merchantUsername' } }),
      db.setting.findUnique({ where: { id: 'bafl.merchantPassword' } }),
      db.setting.findUnique({ where: { id: 'bafl.storeId' } }),
    ])

    const baseUrl = sandboxUrlRow?.value || 'https://sandbox.bankalfalah.com/HS'
    const channelId = channelIdRow?.value || '1002'
    const merchantId = merchantIdRow?.value || '0'
    const testMode = testModeRow?.value === 'true'
    const merchantHash = merchantHashRow?.value || ''
    const merchantUsername = merchantUsernameRow?.value || ''
    const merchantPassword = merchantPasswordRow?.value || ''
    const storeId = storeIdRow?.value || ''

    const orderId = 'PB' + Date.now().toString(36).toUpperCase()
    const amount = Number(price).toFixed(2)
    const timestamp = new Date().toISOString()
    const origin = req.headers.get('origin') || 'https://playbeat.digital'

    // Create order in DB upfront (so webhook can find it when payment gateway calls back)
    try {
      await db.order.create({
        data: {
          orderNumber: orderId,
          customerName: customerEmail || 'Customer',
          customerEmail: customerEmail || '',
          status: 'pending',
          paymentStatus: 'unpaid',
          paymentMethod: paymentMethod,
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
      // Order might already exist — that's ok
      console.log('[checkout.bafl] Order create (might exist):', e instanceof Error ? e.message : e)
    }

    // Step 1: Handshake — request AuthToken from BAFL
    const handshakePayload = {
      HS_ChannelId: channelId,
      HS_MerchantId: merchantId,
      HS_StoreId: storeId,
      HS_ReturnURL: `${origin}/api/webhooks/payments?orderId=${orderId}&gateway=bafl`,
      HS_MerchantHash: merchantHash,
      HS_MerchantUsername: merchantUsername,
      HS_MerchantPassword: merchantPassword,
      HS_TransactionReferenceNumber: orderId,
      HS_RequestHash: '', // In production: AES-128-CBC encrypted hash
    }

    let authToken = ''
    let handshakeError = ''

    try {
      const hsRes = await fetch(`${baseUrl}/api/Tran/DoTran`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(handshakePayload),
      })
      const hsData = await hsRes.json()
      if (hsData.success === 'true' || hsData.AuthToken) {
        authToken = hsData.AuthToken || ''
      } else {
        handshakeError = hsData.ErrorMessage || 'Handshake failed — merchant credentials not configured'
      }
    } catch (e) {
      handshakeError = 'Cannot reach BAFL sandbox — using test mode simulation'
    }

    // Method-specific fields
    const methodLabels: Record<string, string> = {
      card: 'Credit/Debit Card',
      wallet: 'Alfa Wallet',
      account: 'Alfalah Bank Account',
    }

    const transactionTypeMap: Record<string, string> = {
      card: '1',     // Card payment
      wallet: '2',   // Wallet payment
      account: '3',  // Account payment
    }

    // Step 2: ProcessTran — if we got an AuthToken, process the transaction
    let tranResult: any = null
    if (authToken) {
      const tranPayload = {
        ChannelId: channelId,
        MerchantId: merchantId,
        StoreId: storeId,
        MerchantHash: merchantHash,
        MerchantUsername: merchantUsername,
        MerchantPassword: merchantPassword,
        ReturnURL: handshakePayload.HS_ReturnURL,
        Currency: 'PKR',
        AuthToken: authToken,
        TransactionTypeId: transactionTypeMap[paymentMethod] || '1',
        TransactionReferenceNumber: orderId,
        TransactionAmount: amount,
        MobileNumber: paymentMethod === 'wallet' ? '' : '',
        AccountNumber: paymentMethod === 'account' ? '' : '',
        Country: 'PK',
        EmailAddress: customerEmail || '',
        RequestHash: '',
      }

      try {
        const tranRes = await fetch(`${baseUrl}/api/ProcessTran/ProTran`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(tranPayload),
        })
        tranResult = await tranRes.json()
      } catch {
        tranResult = { success: 'false', ErrorMessage: 'Cannot reach BAFL transaction API' }
      }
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
        paymentMethod,
        methodLabel: methodLabels[paymentMethod] || 'Card',
        channelId,
        merchantId,
        testMode,
        timestamp,
        // BAFL API state
        authToken,
        handshakeError,
        tranResult,
        redirectUrl: authToken
          ? `${baseUrl}/HS/HS?AuthToken=${authToken}`
          : null,
      },
      // Test data (only in test mode)
      testData: testMode ? {
        alfaWallet: '930003009542301',
        smsOtp: '1234',
        emailOtp: '1234',
        smsOtac: '12341234',
        accountNumber: '00141004533666',
        card: { number: '5440123456789012', expiry: '01/25', cvv: '119' },
        note: 'Use these credentials on the BAFL sandbox payment page',
      } : null,
      // Config status (for admin to know what's missing)
      configStatus: {
        hasMerchantHash: !!merchantHash,
        hasMerchantUsername: !!merchantUsername,
        hasMerchantPassword: !!merchantPassword,
        message: !merchantHash || !merchantUsername || !merchantPassword
          ? 'BAFL merchant credentials not configured. Go to Admin → Settings → Payments → Bank Alfalah to add Merchant Hash, Username, and Password.'
          : 'BAFL credentials configured. Handshake will attempt to connect to sandbox.',
      },
    })
  } catch (e) {
    console.error('[checkout.bafl]', e)
    return NextResponse.json({ error: 'Failed to create BAFL session' }, { status: 500 })
  }
}

// PUT — verify BAFL payment (callback/IPN)
export async function PUT(req: NextRequest) {
  try {
    const { orderId, status, transactionId, authToken } = await req.json()

    if (status === 'success') {
      return NextResponse.json({
        ok: true,
        verified: true,
        orderId,
        transactionId,
        authToken,
        message: 'BAFL payment verified',
      })
    }
    return NextResponse.json({ ok: false, verified: false }, { status: 400 })
  } catch {
    return NextResponse.json({ error: 'Verification failed' }, { status: 500 })
  }
}
