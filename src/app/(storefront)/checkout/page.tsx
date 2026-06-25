'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { Gamepad2, Lock, CheckCircle2, ArrowLeft, Shield, Zap, Clock, Loader2, CreditCard, Smartphone, Building, Home, FileText } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useCustomerAuth } from '@/lib/customer-auth'
import { formatPKR } from '@/lib/currency'
import { toast } from 'sonner'

type Gateway = 'stripe-card' | 'easypaisa' | 'jazzcash' | 'bafl-card' | 'bafl-wallet' | 'bafl-account'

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
  const [selectedGateway, setSelectedGateway] = useState<Gateway>('stripe-card')
  const [baflSession, setBaflSession] = useState<any>(null)
  const [testData, setTestData] = useState<any>(null)

  useEffect(() => { if (!authLoading && !user) { toast.info('Please sign in to checkout'); router.push('/login') } }, [authLoading, user, router])
  useEffect(() => { if (user) setInfo({ name: user.name, email: user.email, phone: user.phone || '' }) }, [user])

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

      // Initialize Stripe with the publishable key + Stripe Connect account ID
      const stripeOpts: any = {}
      if (data.session.stripeAccountId) {
        stripeOpts.stripeAccount = data.session.stripeAccountId
      }
      const stripe = (window as any).Stripe(data.session.publishableKey, stripeOpts)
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

  // Handle Easypaisa / JazzCash / BAFL — these route through the BAFL gateway simulation
  // (In production, each would redirect to the respective gateway's hosted checkout page)
  const handleGatewayPay = async (method: string) => {
    if (!info.name || !info.email) { toast.error('Please fill in your details'); return }
    if (!info.phone && (method === 'easypaisa' || method === 'jazzcash')) {
      toast.error('Mobile number is required for Easypaisa / JazzCash')
      return
    }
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

      // Simulate gateway redirect + callback (in production, redirect to actual gateway)
      const methodLabel = method === 'easypaisa' ? 'Easypaisa' : method === 'jazzcash' ? 'JazzCash' : 'Bank Alfalah'
      toast.info(`Redirecting to ${methodLabel}...`, { description: 'You will be redirected to the secure payment gateway.' })
      await new Promise((r) => setTimeout(r, 2500))

      // Verify payment
      const verifyRes = await fetch('/api/checkout/bafl', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: data.session.orderId, status: 'success', transactionId: method.toUpperCase().slice(0, 4) + Date.now().toString(36).toUpperCase() }),
      })
      const verifyData = await verifyRes.json()
      if (verifyData.verified) {
        setSession({ ...data.session, paymentMethod: method })
        setPaid(true)
        toast.success('Payment successful!')
      } else {
        toast.error('Verification failed')
      }
    } catch { toast.error('Payment failed') } finally { setProcessing(false) }
  }

  if (authLoading || !user) return <div className="flex min-h-[60vh] items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-yellow-500" /></div>

  // Success screen — with "Go to Home" button that redirects to home with order ID
  if (paid) {
    const goHome = () => {
      router.push(`/?orderId=${session?.orderId}&status=success`)
    }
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
              <div className="flex justify-between py-1"><span className="text-muted-foreground">Order ID:</span><span className="font-mono font-bold text-emerald-500">{session?.orderId}</span></div>
              <div className="flex justify-between py-1"><span className="text-muted-foreground">Product:</span><span className="font-medium">{productName}</span></div>
              <div className="flex justify-between py-1"><span className="text-muted-foreground">Duration:</span><span className="font-medium">{duration}</span></div>
              <div className="flex justify-between py-1"><span className="text-muted-foreground">Amount:</span><span className="font-bold text-emerald-500">{formatPKR(total)}</span></div>
              <div className="flex justify-between py-1"><span className="text-muted-foreground">Payment:</span><span className="font-medium capitalize">{session?.paymentMethod || 'card'}</span></div>
            </div>
            {/* Primary CTA: Go to Home (redirects to home with order ID) */}
            <div className="mt-6 flex flex-col gap-3">
              <Button className="w-full pb-gradient-brand gap-2" onClick={goHome}>
                <Home className="h-4 w-4" /> Go to Home
              </Button>
              <div className="grid grid-cols-2 gap-3">
                <Link href="/profile"><Button variant="outline" className="w-full gap-2"><FileText className="h-4 w-4" /> View Orders</Button></Link>
                <Link href="/games"><Button variant="outline" className="w-full gap-2"><Gamepad2 className="h-4 w-4" /> Keep Shopping</Button></Link>
              </div>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              Order ID <span className="font-mono font-semibold text-foreground">{session?.orderId}</span> — keep this for your records.
            </p>
          </motion.div>
        </div>
      </div>
    )
  }

  const gatewayButtons: { id: Gateway; label: string; desc: string; logo: string; logoAlt?: string; icon?: any; color: string }[] = [
    { id: 'easypaisa', label: 'Easypaisa', desc: 'Mobile wallet', logo: '/payment-logos/easypaisa.png', logoAlt: 'Easypaisa', color: 'border-emerald-500' },
    { id: 'jazzcash', label: 'JazzCash', desc: 'Mobile wallet', logo: '/payment-logos/jazzcash.png', logoAlt: 'JazzCash', color: 'border-red-500' },
    { id: 'stripe-card', label: 'Debit/Credit Card', desc: 'Visa, Mastercard', logo: '', icon: CreditCard, color: 'border-blue-500' },
    { id: 'bafl-card', label: 'Bank Alfalah Card', desc: 'Credit/Debit', logo: '/payment-logos/bank-alfalah.png', logoAlt: 'BAFL', color: 'border-blue-700' },
  ]

  return (
    <div className="pb-app-bg min-h-[calc(100vh-4rem)]">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <Link href={type ? `/${type.toLowerCase().replace(/\s+/g, '')}` : '/'} className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="h-3.5 w-3.5" /> Continue Shopping</Link>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Checkout</h1>
        <p className="mt-1 text-sm text-muted-foreground">Complete your purchase securely — 100% safe payment</p>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-5">
          <div className="space-y-6 lg:col-span-3">
            {/* Customer info */}
            <div className="pb-glass rounded-2xl p-5">
              <h2 className="mb-4 text-sm font-semibold">Customer Information</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5"><Label>Full Name</Label><Input value={info.name} onChange={(e) => setInfo({ ...info, name: e.target.value })} /></div>
                <div className="space-y-1.5"><Label>Email</Label><Input value={info.email} onChange={(e) => setInfo({ ...info, email: e.target.value })} type="email" /></div>
                <div className="space-y-1.5"><Label>Mobile Number (WhatsApp)</Label><Input value={info.phone} onChange={(e) => setInfo({ ...info, phone: e.target.value })} placeholder="03xx xxx xxxx" /></div>
              </div>
            </div>

            {/* Payment Gateway Selection */}
            <div className="pb-glass rounded-2xl p-5">
              <h2 className="mb-1 flex items-center gap-2 text-sm font-semibold">
                <Lock className="h-4 w-4 text-emerald-500" /> Select Payment Method
              </h2>
              <p className="mb-4 text-xs text-muted-foreground">100% secure payment · 256-bit SSL encryption · Your card details are never stored</p>

              {/* Gateway buttons grid — Easypaisa, JazzCash, Card, BAFL */}
              <div className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {gatewayButtons.map((gw) => {
                  const active = selectedGateway === gw.id
                  return (
                    <button
                      key={gw.id}
                      onClick={() => { setSelectedGateway(gw.id); setSession(null); setBaflSession(null); setTestData(null) }}
                      className={`flex flex-col items-center gap-1.5 rounded-xl border-2 p-3 transition ${active ? `${gw.color} bg-primary/5 ring-2 ring-primary/20` : 'border-border hover:border-primary/40'}`}
                    >
                      {gw.logo ? (
                        <img src={gw.logo} alt={gw.logoAlt || gw.label} className="h-7 w-auto object-contain" />
                      ) : gw.icon ? (
                        <gw.icon className="h-6 w-6 text-blue-500" />
                      ) : null}
                      <span className="text-[11px] font-semibold leading-tight">{gw.label}</span>
                      <span className="text-[9px] text-muted-foreground">{gw.desc}</span>
                    </button>
                  )
                })}
              </div>

              {/* Easypaisa payment */}
              {selectedGateway === 'easypaisa' && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3">
                    <img src="/payment-logos/easypaisa.png" alt="Easypaisa" className="h-6" />
                    <div>
                      <p className="text-xs font-semibold">Pay with Easypaisa</p>
                      <p className="text-[10px] text-muted-foreground">You&apos;ll be redirected to Easypaisa&apos;s secure payment page</p>
                    </div>
                  </div>
                  {testData && (
                    <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs">
                      <p className="mb-1 font-bold text-amber-500">🧪 Test Mode</p>
                      <p>Mobile: <span className="font-mono">{info.phone || '03XX XXXXXXX'}</span> · OTP: <span className="font-mono">1234</span></p>
                    </div>
                  )}
                  <Button className="w-full bg-emerald-500 gap-2 hover:bg-emerald-600" onClick={() => handleGatewayPay('easypaisa')} disabled={processing}>
                    {processing ? <><Loader2 className="h-4 w-4 animate-spin" /> Processing... </> : <><Smartphone className="h-4 w-4" /> Pay {formatPKR(total)} via Easypaisa</>}
                  </Button>
                </div>
              )}

              {/* JazzCash payment */}
              {selectedGateway === 'jazzcash' && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/5 p-3">
                    <img src="/payment-logos/jazzcash.png" alt="JazzCash" className="h-6" />
                    <div>
                      <p className="text-xs font-semibold">Pay with JazzCash</p>
                      <p className="text-[10px] text-muted-foreground">You&apos;ll be redirected to JazzCash&apos;s secure payment page</p>
                    </div>
                  </div>
                  {testData && (
                    <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs">
                      <p className="mb-1 font-bold text-amber-500">🧪 Test Mode</p>
                      <p>Mobile: <span className="font-mono">{info.phone || '03XX XXXXXXX'}</span> · OTP: <span className="font-mono">1234</span></p>
                    </div>
                  )}
                  <Button className="w-full bg-red-500 gap-2 hover:bg-red-600" onClick={() => handleGatewayPay('jazzcash')} disabled={processing}>
                    {processing ? <><Loader2 className="h-4 w-4 animate-spin" /> Processing... </> : <><Smartphone className="h-4 w-4" /> Pay {formatPKR(total)} via JazzCash</>}
                  </Button>
                </div>
              )}

              {/* Stripe — Card */}
              {selectedGateway === 'stripe-card' && (
                <div className="space-y-3">
                  {!session && (
                    <>
                      <p className="text-xs text-muted-foreground">Click below to load secure Stripe payment form (Visa, Mastercard, JazzCash, Easypaisa).</p>
                      <Button className="w-full pb-gradient-brand gap-2" onClick={initPayment} disabled={processing || !stripeReady}>
                        {processing ? <><Loader2 className="h-4 w-4 animate-spin" /> Loading...</> : <><Lock className="h-4 w-4" /> Load Card Form</>}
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
                  <Button className="w-full pb-gradient-brand gap-2" onClick={() => handleGatewayPay('card')} disabled={processing}>
                    {processing ? <><Loader2 className="h-4 w-4 animate-spin" /> Redirecting...</> : <><Lock className="h-4 w-4" /> Pay {formatPKR(total)} via Card</>}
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
                <div className="flex items-center gap-2 text-xs text-muted-foreground"><Shield className="h-3.5 w-3.5 text-emerald-500" /> Secured by 256-bit SSL encryption</div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground"><Zap className="h-3.5 w-3.5 text-yellow-500" /> Instant delivery after payment</div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground"><Clock className="h-3.5 w-3.5 text-blue-500" /> 24/7 customer support</div>
              </div>
              {/* Accepted payment methods */}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
                <img src="/payment-logos/visa.png" alt="Visa" className="h-5" />
                <img src="/payment-logos/mastercard.png" alt="Mastercard" className="h-5" />
                <img src="/payment-logos/jazzcash.png" alt="JazzCash" className="h-5" />
                <img src="/payment-logos/easypaisa.png" alt="Easypaisa" className="h-5" />
                <img src="/payment-logos/bank-alfalah.png" alt="BAFL" className="h-5" />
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
