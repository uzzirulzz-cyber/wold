'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { ShoppingCart, Trash2, Plus, Minus, ArrowLeft, Lock, Loader2, Gamepad2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useCustomerAuth } from '@/lib/customer-auth'
import { useCart } from '@/lib/cart-store'
import { formatPKR } from '@/lib/currency'
import { toast } from 'sonner'

export default function CartPage() {
  const router = useRouter()
  const { user, loading: authLoading } = useCustomerAuth()
  const { items, total, count, fetchCart, updateQuantity, removeItem } = useCart()
  const [checkingOut, setCheckingOut] = useState(false)

  useEffect(() => {
    if (!authLoading && !user) {
      toast.info('Please sign in to view your cart')
      router.push('/login')
    }
  }, [authLoading, user, router])

  useEffect(() => { if (user) fetchCart() }, [user, fetchCart])

  const tax = Math.round(total * 0.05 * 100) / 100
  const grandTotal = Math.round((total + tax) * 100) / 100

  const handleCheckout = () => {
    if (items.length === 0) { toast.error('Your cart is empty'); return }
    setCheckingOut(true)
    // Redirect to checkout with first item (multi-item checkout can be added later)
    const first = items[0]
    const params = new URLSearchParams({
      productId: first.productId,
      name: first.productName,
      duration: first.duration,
      price: String(grandTotal),
      type: first.productType,
    })
    router.push(`/checkout?${params.toString()}`)
  }

  if (authLoading || !user) {
    return <div className="flex min-h-[60vh] items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-yellow-500" /></div>
  }

  return (
    <div className="pb-app-bg min-h-[calc(100vh-4rem)]">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <Link href="/" className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-3.5 w-3.5" /> Continue Shopping
        </Link>

        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl pb-gradient-brand shadow-lg">
            <ShoppingCart className="h-6 w-6 text-navy" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">Shopping Cart</h1>
            <p className="text-sm text-muted-foreground">{count} item(s) in your cart</p>
          </div>
        </div>

        {items.length === 0 ? (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mt-8">
            <div className="pb-glass flex flex-col items-center justify-center gap-4 rounded-2xl p-12 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                <ShoppingCart className="h-8 w-8" />
              </div>
              <div>
                <p className="font-semibold">Your cart is empty</p>
                <p className="mt-1 text-sm text-muted-foreground">Browse products and add items to your cart.</p>
              </div>
              <Link href="/games"><Button className="pb-gradient-brand">Browse Products</Button></Link>
            </div>
          </motion.div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-5">
            {/* Cart items */}
            <div className="space-y-3 lg:col-span-3">
              {items.map((item) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="pb-glass flex items-center gap-3 rounded-2xl p-4"
                >
                  {item.image ? (
                    <img src={item.image} alt={item.productName} className="h-16 w-16 rounded-xl object-cover ring-1 ring-border" />
                  ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-gradient-to-br from-yellow-500 to-amber-500 text-navy">
                      <Gamepad2 className="h-7 w-7" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{item.productName}</p>
                    <p className="text-xs text-muted-foreground">{item.productType} · {item.duration}</p>
                    <p className="mt-1 text-sm font-bold text-yellow-500">{formatPKR(item.price)}</p>
                  </div>
                  {/* Quantity controls */}
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-border hover:bg-accent"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="w-8 text-center text-sm font-bold">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-border hover:bg-accent"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                  <button
                    onClick={() => { removeItem(item.id); toast.success('Removed from cart') }}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-red-500/10 hover:text-red-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </motion.div>
              ))}
            </div>

            {/* Order summary */}
            <div className="lg:col-span-2">
              <div className="pb-glass sticky top-20 rounded-2xl p-5">
                <h2 className="mb-4 text-sm font-semibold">Order Summary</h2>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between"><span className="text-muted-foreground">Subtotal ({count} items)</span><span className="font-medium">{formatPKR(total)}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Tax (5%)</span><span className="font-medium">{formatPKR(tax)}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Delivery</span><span className="font-medium text-emerald-500">FREE</span></div>
                  <div className="my-2 border-t border-border" />
                  <div className="flex justify-between text-base"><span className="font-bold">Total</span><span className="font-bold pb-gradient-text pb-count">{formatPKR(grandTotal)}</span></div>
                </div>
                <Button size="lg" className="mt-5 w-full pb-gradient-brand gap-2" onClick={handleCheckout} disabled={checkingOut}>
                  {checkingOut ? <><Loader2 className="h-5 w-5 animate-spin" /> Redirecting...</> : <><Lock className="h-4 w-4" /> Checkout</>}
                </Button>
                <p className="mt-3 text-center text-[10px] text-muted-foreground">Secure checkout via Stripe & Bank Alfalah</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
