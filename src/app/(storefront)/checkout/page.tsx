'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { Gamepad2, Lock, CheckCircle2, ArrowLeft, Shield, Zap, Clock, Loader2, CreditCard, Smartphone, Building, Bitcoin } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useCustomerAuth } from '@/lib/customer-auth'
import { formatPKR } from '@/lib/currency'
import { toast } from 'sonner'

function CheckoutContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user, loading: authLoading } = useCustomerAuth()

  const productId = searchParams.get('productId') || ''
  const productName = searchParams.get('name') || 'Product'
  const duration = searchParams.get('duration') || '1 Month'
  const price = Number(searchParams.get('price') || 0)
  const type = searchParams.get('type') || ''

  const [processing, setProcessing] = useState(false)
  const [paid, setPaid] = useState(false)
  const [session, setSession] = useState<any>(null)
  const [info, setInfo] = useState({ name: '', email: '', phone: '' })
  const [stripeReady, setStripeReady] = useState(false)
  const [stripeElements, setStripeElements] = useState<any>(null)
  const [stripeInstance, setStripeInstance] = useState<any>(null)
  const [selectedGateway, setSelectedGateway] = useState<'stripe' | 'bafl-card' | 'bafl-wallet' | 'bafl-account'>('stripe')
  const [baflSession, setBaflSession] = useState<any>(null)
  const [testData, setTestData] = useState<any>(null)

  useEffect(() => { if (!authLoading && !user) { toast.info('Please sign in to checkout'); router.push('/login') } }, [authLoading, user, router])
  useEffect(() => { if (user) setInfo({ name: user.name, email: user.email, phone: '' }) }, [user])

  // Load Stripe.js
  useEffect(() => {
    const script = document.createElement('script')
    script.src = 'https://js.stripe.com/v3/'
    script.async = true
    script.onload = () => setStripeReady(true)
    document.body.appendChild(script)
    return () => { document.body.removeChild(script) }
  }, [])

  const tax = Math.round(price * 0.05 * 100) / 100
  const total = Math.round((price + tax) * 100) / 100

  const initPayment = async () => {
    if (!info.name || !info.email) { toast.error('Please fill in your details'); return }
    setProcessing(true)

    try {
      // Create payment intent via our API
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, duration, price: total, productName, customerEmail: info.email }),
      })
      const data = await res.json()

      if (!res.ok) { toast.error(data.error || 'Failed to initiate payment'); setProcessing(false); return }
      setSession(data.session)

      // Initialize Stripe with the publishable key
      const stripe = (window as any).Stripe(data.session.publishableKey)
      setStripeInstance(stripe)

      // Create payment element
      const elements = stripe.elements({
        clientSecret: data.session.clientSecret,
        appearance: { theme: 'night', variables: { colorPrimary: '#eab308', colorBackground: '#1a1f35', colorText: '#cbd5e1', colorDanger: '#ef4444', borderRadius: '12px' } },
      })
      setStripeElements(elements)

      // Mount the payment element
      const paymentElement = elements.create('payment', { layout: { type: 'tabs', defaultCollapsed: false } })
      paymentElement.mount('#stripe-payment-element')
      setProcessing(false)
    } catch {
      toast.error('Failed to start payment')
      setProcessing(false)
    }
  }

  const handlePay = async () => {
    if (!stripeInstance || !stripeElements) { toast.error('Payment form not ready'); return }
    setProcessing(true)

    try {
      const { error, paymentIntent } = await stripeInstance.confirmPayment({
        elements: stripeElements,
        confirmParams: { return_url: window.location.href },
        redirect: 'if_required',
      })

      if (error) {
        toast.error(error.message || 'Payment failed')
        setProcessing(false)
      } else if (paymentIntent && paymentIntent.status === 'succeeded') {
        // Verify with our server
        const verifyRes = await fetch('/api/checkout', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ paymentIntentId: paymentIntent.id }),
        })
        const verifyData = await verifyRes.json()

        if (verifyData.verified) {
          setPaid(true)
          toast.success('Payment successful!')
        } else {
          toast.error('Verification failed')
        }
        setProcessing(false)
      }
    } catch {
      toast.error('Payment failed')
      setProcessing(false)
    }
  }

  const handleBaflPay = async (method: string) => {
    if (!info.name || !info.email) { toast.error('Please fill in your details'); return }
    setProcessing(true)
    try {
      const res = await fetch('/api/checkout/bafl', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, duration, price: total, productName, customerEmail: info.email, paymentMethod: method }),
      })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error || 'Failed'); setProcessing(false); return }
      setBaflSession(data.session)
      if (data.testData) setTestData(data.testData)

      // Simulate BAFL payment redirect + callback (in production, redirect to BAFL gateway)
      await new Promise((r) => setTimeout(r, 2500))

      // Verify payment
      const verifyRes = await fetch('/api/checkout/bafl', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: data.session.orderId, status: 'success', transactionId: 'BAFL' + Date.now().toString(36).toUpperCase() }),
      })
      const verifyData = await verifyRes.json()
      if (verifyData.verified) {
        setSession(data.session)
        setPaid(true)
        toast.success('Payment successful!')
      } else {
        toast.error('Verification failed')
      }
    } catch { toast.error('Payment failed') } finally { setProcessing(false) }
  }

  if (authLoading || !user) return <div className="flex min-h-[60vh] items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-yellow-500" /></div>

  // Success screen
  if (paid) {
    return (
      <div className="pb-app-bg min-h-[calc(100vh-4rem)]">
        <div className="mx-auto max-w-lg px-4 py-12">
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="pb-glass rounded-3xl p-8 text-center">
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 200, delay: 0.2 }} className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500/10">
              <CheckCircle2 className="h-12 w-12 text-emerald-500" />
            </motion.div>
            <h1 className="text-2xl font-extrabold">Payment Successful!</h1>
            <p className="mt-2 text-sm text-muted-foreground">Your order has been confirmed. Product details sent to your email.</p>
            <div className="mt-6 rounded-xl border border-border bg-muted/20 p-4 text-left text-sm">
              <div className="flex justify-between py-1"><span className="text-muted-foreground">Order ID:</span><span className="font-mono font-bold">{session?.orderId}</span></div>
              <div className="flex justify-between py-1"><span className="text-muted-foreground">Product:</span><span className="font-medium">{productName}</span></div>
              <div className="flex justify-between py-1"><span className="text-muted-foreground">Duration:</span><span className="font-medium">{duration}</span></div>
              <div className="flex justify-between py-1"><span className="text-muted-foreground">Amount:</span><span className="font-bold text-emerald-500">{formatPKR(total)}</span></div>
            </div>
            <div className="mt-6 flex gap-3">
              <Link href="/" className="flex-1"><Button variant="outline" className="w-full">Back to Store</Button></Link>
              <Link href="/profile" className="flex-1"><Button className="w-full pb-gradient-brand">View Orders</Button></Link>
            </div>
          </motion.div>
        </div>
      </div>
    )
  }

  return (
    <div className="pb-app-bg min-h-[calc(100vh-4rem)]">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <Link href={`/${type.toLowerCase().replace(/\s+/g, '')}`} className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="h-3.5 w-3.5" /> Continue Shopping</Link>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Checkout</h1>
        <p className="mt-1 text-sm text-muted-foreground">Complete your purchase securely — Stripe & Bank Alfalah</p>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-5">
          <div className="space-y-6 lg:col-span-3">
            {/* Customer info */}
            <div className="pb-glass rounded-2xl p-5">
              <h2 className="mb-4 text-sm font-semibold">Customer Information</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5"><Label>Full Name</Label><Input value={info.name} onChange={(e) => setInfo({ ...info, name: e.target.value })} /></div>
                <div className="space-y-1.5"><Label>Email</Label><Input value={info.email} onChange={(e) => setInfo({ ...info, email: e.target.value })} type="email" /></div>
                <div className="space-y-1.5"><Label>Phone (WhatsApp)</Label><Input value={info.phone} onChange={(e) => setInfo({ ...info, phone: e.target.value })} placeholder="03xx xxx xxxx" /></div>
              </div>
            </div>

            {/* Payment Gateway Selection */}
            <div className="pb-glass rounded-2xl p-5">
              <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold">
                <Lock className="h-4 w-4 text-emerald-500" /> Select Payment Method
              </h2>

              {/* Gateway tabs */}
              <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <button onClick={() => { setSelectedGateway('stripe'); setSession(null); setBaflSession(null) }} className={`flex flex-col items-center gap-1.5 rounded-xl border-2 p-3 transition ${selectedGateway === 'stripe' ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40'}`}>
                  <CreditCard className="h-5 w-5 text-blue-500" />
                  <span className="text-[10px] font-medium">Stripe</span>
                </button>
                <button onClick={() => { setSelectedGateway('bafl-card'); setSession(null); setBaflSession(null) }} className={`flex flex-col items-center gap-1.5 rounded-xl border-2 p-3 transition ${selectedGateway === 'bafl-card' ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40'}`}>
                  <img src="/payment-logos/bank-alfalah.png" alt="BAFL" className="h-5 object-contain" />
                  <span className="text-[10px] font-medium">BAFL Card</span>
                </button>
                <button onClick={() => { setSelectedGateway('bafl-wallet'); setSession(null); setBaflSession(null) }} className={`flex flex-col items-center gap-1.5 rounded-xl border-2 p-3 transition ${selectedGateway === 'bafl-wallet' ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40'}`}>
                  <Smartphone className="h-5 w-5 text-emerald-500" />
                  <span className="text-[10px] font-medium">Alfa Wallet</span>
                </button>
                <button onClick={() => { setSelectedGateway('bafl-account'); setSession(null); setBaflSession(null) }} className={`flex flex-col items-center gap-1.5 rounded-xl border-2 p-3 transition ${selectedGateway === 'bafl-account' ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40'}`}>
                  <Building className="h-5 w-5 text-slate-400" />
                  <span className="text-[10px] font-medium">BAFL Account</span>
                </button>
              </div>

              {/* Stripe payment */}
              {selectedGateway === 'stripe' && (
                <div className="space-y-3">
                  {!session && (
                    <>
                      <p className="text-xs text-muted-foreground">Click below to load secure Stripe payment form (Visa, Mastercard, JazzCash, Easypaisa).</p>
                      <Button className="w-full pb-gradient-brand gap-2" onClick={initPayment} disabled={processing || !stripeReady}>
                        {processing ? <><Loader2 className="h-4 w-4 animate-spin" /> Loading...</> : <><Lock className="h-4 w-4" /> Load Stripe Form</>}
                      </Button>
                      {!stripeReady && <p className="text-center text-[10px] text-muted-foreground">Loading Stripe.js...</p>}
                    </>
                  )}
                  {session && (
                    <div className="space-y-4">
                      <div id="stripe-payment-element" className="min-h-[200px]" />
                      <Button className="w-full pb-gradient-brand gap-2" onClick={handlePay} disabled={processing}>
                        {processing ? <><Loader2 className="h-4 w-4 animate-spin" /> Processing...</> : <><Lock className="h-4 w-4" /> Pay {formatPKR(total)}</>}
                      </Button>
                    </div>
                  )}
                </div>
              )}

              {/* Bank Alfalah — Card */}
              {selectedGateway === 'bafl-card' && (
                <div className="space-y-3">
                  <p className="text-xs text-muted-foreground">Pay with Credit/Debit Card via Bank Alfalah Payment Gateway.</p>
                  {testData && (
                    <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs">
                      <p className="mb-1 font-bold text-amber-500">🧪 Test Mode — Use these details:</p>
                      <p>Card: <span className="font-mono">{testData.card.number}</span></p>
                      <p>Expiry: <span className="font-mono">{testData.card.expiry}</span> · CVV: <span className="font-mono">{testData.card.cvv}</span></p>
                    </div>
                  )}
                  <Button className="w-full pb-gradient-brand gap-2" onClick={() => handleBaflPay('card')} disabled={processing}>
                    {processing ? <><Loader2 className="h-4 w-4 animate-spin" /> Redirecting...</> : <><Lock className="h-4 w-4" /> Pay {formatPKR(total)} via Card</>}
                  </Button>
                </div>
              )}

              {/* Bank Alfalah — Alfa Wallet */}
              {selectedGateway === 'bafl-wallet' && (
                <div className="space-y-3">
                  <p className="text-xs text-muted-foreground">Pay with Alfa Wallet (Bank Alfalah mobile wallet).</p>
                  {testData && (
                    <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs">
                      <p className="mb-1 font-bold text-amber-500">🧪 Test Mode — Use these details:</p>
                      <p>Alfa Wallet: <span className="font-mono">{testData.alfaWallet}</span></p>
                      <p>SMS OTP: <span className="font-mono">{testData.smsOtp}</span> · Email OTP: <span className="font-mono">{testData.emailOtp}</span></p>
                      <p>SMS OTAC: <span className="font-mono">{testData.smsOtac}</span></p>
                    </div>
                  )}
                  <Button className="w-full pb-gradient-brand gap-2" onClick={() => handleBaflPay('wallet')} disabled={processing}>
                    {processing ? <><Loader2 className="h-4 w-4 animate-spin" /> Redirecting...</> : <><Smartphone className="h-4 w-4" /> Pay {formatPKR(total)} via Alfa Wallet</>}
                  </Button>
                </div>
              )}

              {/* Bank Alfalah — Account */}
              {selectedGateway === 'bafl-account' && (
                <div className="space-y-3">
                  <p className="text-xs text-muted-foreground">Pay with your Bank Alfalah account.</p>
                  {testData && (
                    <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs">
                      <p className="mb-1 font-bold text-amber-500">🧪 Test Mode — Use these details:</p>
                      <p>Account Number: <span className="font-mono">{testData.accountNumber}</span></p>
                      <p>SMS OTP: <span className="font-mono">{testData.smsOtp}</span> · SMS OTAC: <span className="font-mono">{testData.smsOtac}</span></p>
                    </div>
                  )}
                  <Button className="w-full pb-gradient-brand gap-2" onClick={() => handleBaflPay('account')} disabled={processing}>
                    {processing ? <><Loader2 className="h-4 w-4 animate-spin" /> Redirecting...</> : <><Building className="h-4 w-4" /> Pay {formatPKR(total)} via Account</>}
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* Order summary */}
          <div className="lg:col-span-2">
            <div className="pb-glass sticky top-20 rounded-2xl p-5">
              <h2 className="mb-4 text-sm font-semibold">Order Summary</h2>
              <div className="flex items-center gap-3 rounded-xl border border-border p-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-yellow-500 to-amber-500 text-navy"><Gamepad2 className="h-6 w-6" /></div>
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{productName}</p><p className="text-xs text-muted-foreground">{type} · {duration}</p></div>
              </div>
              <div className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span className="font-medium">{formatPKR(price)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Tax (5%)</span><span className="font-medium">{formatPKR(tax)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Delivery</span><span className="font-medium text-emerald-500">FREE</span></div>
                <div className="my-2 border-t border-border" />
                <div className="flex justify-between text-base"><span className="font-bold">Total</span><span className="font-bold pb-gradient-text pb-count">{formatPKR(total)}</span></div>
              </div>
              <div className="mt-4 space-y-1.5">
                <div className="flex items-center gap-2 text-xs text-muted-foreground"><Shield className="h-3.5 w-3.5 text-emerald-500" /> Secured by Stripe (256-bit SSL)</div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground"><Zap className="h-3.5 w-3.5 text-yellow-500" /> Instant delivery after payment</div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground"><Clock className="h-3.5 w-3.5 text-blue-500" /> 24/7 customer support</div>
              </div>
              {/* Accepted cards */}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
                <img src="/payment-logos/visa.png" alt="Visa" className="h-5" />
                <img src="/payment-logos/mastercard.png" alt="Mastercard" className="h-5" />
                <img src="/payment-logos/jazzcash.png" alt="JazzCash" className="h-5" />
                <img src="/payment-logos/easypaisa.png" alt="Easypaisa" className="h-5" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function CheckoutPage() {
  return <Suspense fallback={<div className="flex min-h-[60vh] items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-yellow-500" /></div>}><CheckoutContent /></Suspense>
}
