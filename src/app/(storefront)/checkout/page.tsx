'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { Gamepad2, Lock, CheckCircle2, ArrowLeft, Shield, Zap, Clock, Loader2, CreditCard, Smartphone, Wallet, Home, FileText } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useCustomerAuth } from '@/lib/customer-auth'
import { formatPKR } from '@/lib/currency'
import { toast } from 'sonner'

type Gateway = 'paybost-card' | 'paybost-easypaisa' | 'paybost-jazzcash' | 'paybost-wallet'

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
  const [selectedGateway, setSelectedGateway] = useState<Gateway>('paybost-card')

  useEffect(() => { if (!authLoading && !user) { toast.info('Please sign in to checkout'); router.push('/login') } }, [authLoading, user, router])
  useEffect(() => { if (user) setInfo({ name: user.name, email: user.email, phone: user.phone || '' }) }, [user])

  const tax = Math.round(price * 0.05 * 100) / 100
  const total = Math.round((price + tax) * 100) / 100

  const handlePaybostPay = async () => {
    if (!info.name || !info.email) { toast.error('Please fill in your details'); return }
    if (!info.phone && (selectedGateway === 'paybost-easypaisa' || selectedGateway === 'paybost-jazzcash' || selectedGateway === 'paybost-wallet')) {
      toast.error('Mobile number is required for wallet payments')
      return
    }
    setProcessing(true)
    const method = selectedGateway.replace('paybost-', '')
    try {
      const res = await fetch('/api/checkout/paybost', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId,
          productName,
          duration,
          price: total,
          customerEmail: info.email,
          customerPhone: info.phone,
          paymentMethod: method,
        }),
      })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error || 'Payment failed'); setProcessing(false); return }

      setSession(data.session)

      // If we got a checkout URL, redirect to Paybost hosted checkout
      if (data.session.checkoutUrl && !data.session.simulated) {
        toast.info('Redirecting to Paybost...', { description: 'You will be redirected to the secure payment page.' })
        window.location.href = data.session.checkoutUrl
        return
      }

      // Simulation mode — wait for payment processing
      const methodLabel = data.session.methodLabel || method
      toast.info(`Processing ${methodLabel} payment...`, { description: 'Securing your transaction with 256-bit SSL.' })
      await new Promise((r) => setTimeout(r, 2500))

      // Verify payment
      const verifyRes = await fetch('/api/checkout/paybost', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: data.orderId,
          status: 'success',
          transactionId: 'PB' + Date.now().toString(36).toUpperCase(),
        }),
      })
      const verifyData = await verifyRes.json()
      if (verifyData.verified) {
        setSession({ ...data.session, orderId: data.orderId, paymentMethod: method })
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
            <div className="mt-6 flex flex-col gap-3">
              <Button className="w-full pb-btn-green gap-2 py-3" onClick={goHome}>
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

  const gatewayButtons: { id: Gateway; label: string; desc: string; icon: any; color: string; bgColor: string }[] = [
    { id: 'paybost-card', label: 'Credit/Debit Card', desc: 'Visa, Mastercard', icon: CreditCard, color: 'border-blue-500', bgColor: 'bg-blue-500' },
    { id: 'paybost-easypaisa', label: 'Easypaisa', desc: 'Mobile wallet', icon: Smartphone, color: 'border-emerald-500', bgColor: 'bg-emerald-500' },
    { id: 'paybost-jazzcash', label: 'JazzCash', desc: 'Mobile wallet', icon: Smartphone, color: 'border-red-500', bgColor: 'bg-red-500' },
    { id: 'paybost-wallet', label: 'Wallet Transfer', desc: 'Bank transfer', icon: Wallet, color: 'border-orange-500', bgColor: 'bg-orange-500' },
  ]

  const methodLabels: Record<string, string> = {
    'paybost-card': 'Card',
    'paybost-easypaisa': 'Easypaisa',
    'paybost-jazzcash': 'JazzCash',
    'paybost-wallet': 'Wallet',
  }

  return (
    <div className="pb-app-bg min-h-[calc(100vh-4rem)]">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <Link href={type ? `/${type.toLowerCase().replace(/\s+/g, '')}` : '/'} className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="h-3.5 w-3.5" /> Continue Shopping</Link>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Checkout</h1>
        <p className="mt-1 text-sm text-muted-foreground">Complete your purchase securely — 100% safe payment via Paybost</p>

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
              <p className="mb-4 text-xs text-muted-foreground">100% secure payment · 256-bit SSL encryption · Powered by Paybost</p>

              {/* Gateway buttons grid */}
              <div className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {gatewayButtons.map((gw) => {
                  const active = selectedGateway === gw.id
                  const Icon = gw.icon
                  return (
                    <button
                      key={gw.id}
                      onClick={() => setSelectedGateway(gw.id)}
                      className={`flex flex-col items-center gap-1.5 rounded-xl border-2 p-3 transition ${active ? `${gw.color} bg-primary/5 ring-2 ring-primary/20` : 'border-border hover:border-primary/40'}`}
                    >
                      <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${active ? gw.bgColor + ' text-white' : 'bg-muted text-muted-foreground'}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="text-[11px] font-semibold leading-tight">{gw.label}</span>
                      <span className="text-[9px] text-muted-foreground">{gw.desc}</span>
                    </button>
                  )
                })}
              </div>

              {/* Payment details for selected gateway */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/20 p-3">
                  <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${gatewayButtons.find(g => g.id === selectedGateway)?.bgColor || 'bg-blue-500'} text-white`}>
                    {(() => {
                      const Icon = gatewayButtons.find(g => g.id === selectedGateway)?.icon || CreditCard
                      return <Icon className="h-4 w-4" />
                    })()}
                  </div>
                  <div>
                    <p className="text-xs font-semibold">Pay with {gatewayButtons.find(g => g.id === selectedGateway)?.label}</p>
                    <p className="text-[10px] text-muted-foreground">
                      {selectedGateway === 'paybost-card' && "You'll be redirected to Paybost's secure card payment page"}
                      {selectedGateway === 'paybost-easypaisa' && "Pay via Easypaisa mobile wallet — instant confirmation"}
                      {selectedGateway === 'paybost-jazzcash' && "Pay via JazzCash mobile wallet — instant confirmation"}
                      {selectedGateway === 'paybost-wallet' && "Transfer from any bank wallet to Paybost"}
                    </p>
                  </div>
                </div>

                <Button className="w-full pb-btn-orange gap-2 py-3" onClick={handlePaybostPay} disabled={processing}>
                  {processing ? <><Loader2 className="h-4 w-4 animate-spin" /> Processing... </> : <><Lock className="h-4 w-4" /> Pay {formatPKR(total)} via {methodLabels[selectedGateway]}</>}
                </Button>
              </div>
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
                <div className="flex items-center gap-2 text-xs text-muted-foreground"><Shield className="h-3.5 w-3.5 text-emerald-500" /> Secured by Paybost (256-bit SSL)</div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground"><Zap className="h-3.5 w-3.5 text-yellow-500" /> Instant delivery after payment</div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground"><Clock className="h-3.5 w-3.5 text-blue-500" /> 24/7 customer support</div>
              </div>
              {/* Payment methods */}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <span className="rounded bg-blue-500/10 px-2 py-1 text-[10px] font-bold text-blue-600">VISA</span>
                <span className="rounded bg-orange-500/10 px-2 py-1 text-[10px] font-bold text-orange-600">Mastercard</span>
                <span className="rounded bg-emerald-500/10 px-2 py-1 text-[10px] font-bold text-emerald-600">Easypaisa</span>
                <span className="rounded bg-red-500/10 px-2 py-1 text-[10px] font-bold text-red-600">JazzCash</span>
                <span className="rounded bg-orange-500/10 px-2 py-1 text-[10px] font-bold text-orange-600">Paybost</span>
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
