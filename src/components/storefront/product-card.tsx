'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { motion } from 'framer-motion'
import { Star, ShoppingCart, Flame, TrendingUp, Heart, ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import { formatPKR } from '@/lib/currency'
import { useCustomerAuth } from '@/lib/customer-auth'
import { useCart } from '@/lib/cart-store'
import { cn } from '@/lib/utils'

export type StorefrontProduct = {
  id: string
  name: string
  slug: string
  type: string
  brand?: string
  price: number
  price3m?: number
  price6m?: number
  price1y?: number
  comparePrice?: number | null
  rating?: number
  reviewCount?: number
  salesCount?: number
  images?: string // JSON string of array
  featured?: boolean
  trending?: boolean
  status?: string
}

const TYPE_BADGE_STYLES: Record<string, string> = {
  Games: 'bg-red-500/10 text-red-600 dark:text-red-400 ring-red-500/20',
  'AI Tools': 'bg-blue-500/10 text-blue-600 dark:text-blue-400 ring-blue-500/20',
  'Gift Cards': 'bg-orange-500/10 text-orange-600 dark:text-orange-400 ring-orange-500/20',
  Software: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-emerald-500/20',
  Subscriptions: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 ring-cyan-500/20',
  Accounts: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-amber-500/20',
}

function parseImages(raw?: string): string[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter(Boolean) : []
  } catch {
    return []
  }
}

function Stars({ rating = 0, count }: { rating?: number; count?: number }) {
  const r = Math.round(rating)
  return (
    <div className="flex items-center gap-1">
      <div className="flex items-center">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star
            key={i}
            className={cn(
              'h-3 w-3',
              i <= r ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/40',
            )}
          />
        ))}
      </div>
      {count !== undefined && count > 0 && (
        <span className="text-xs text-muted-foreground">({count})</span>
      )}
    </div>
  )
}

export function ProductCard({
  product,
  index = 0,
  showTrendingBadge = false,
}: {
  product: StorefrontProduct
  index?: number
  showTrendingBadge?: boolean
}) {
  const router = useRouter()
  const { user, wishlist, toggleWishlist, loading: authLoading } = useCustomerAuth()
  const { addItem } = useCart()
  const imgs = parseImages(product.images)
  const cover = imgs[0] || `https://picsum.photos/seed/${product.id || product.slug}/600/400`
  const hasDiscount =
    product.comparePrice && product.comparePrice > product.price
  const discountPct = hasDiscount
    ? Math.round(((product.comparePrice! - product.price) / product.comparePrice!) * 100)
    : 0

  const isWishlisted = wishlist.includes(product.id)

  const onAddToCart = async () => {
    if (authLoading) { toast.info('Loading your session...'); return }
    if (!user) {
      toast.info('Please sign in to buy products', { description: 'You need an account to checkout.' })
      router.push('/login')
      return
    }
    const tier = tiers[selTier] || tiers[0]
    const ok = await addItem({
      productId: product.id,
      productName: product.name,
      productType: product.type,
      duration: tier.label,
      price: tier.price,
      image: cover,
    })
    if (ok) {
      toast.success('Added to cart', { description: `${product.name} — ${tier.label} — ${formatPKR(tier.price)}` })
    } else {
      toast.error('Failed to add to cart')
    }
  }

  const onBuyNow = (duration: string, price: number) => {
    if (authLoading) { toast.info('Loading your session...'); return }
    if (!user) {
      toast.info('Please sign in to buy products', { description: 'You need an account to checkout.' })
      router.push('/login')
      return
    }
    const params = new URLSearchParams({ productId: product.id, name: product.name, duration, price: String(price), type: product.type })
    router.push(`/checkout?${params.toString()}`)
  }

  // Build pricing tiers (only those with price > 0)
  const tiers = [
    { label: '1 Month', price: product.price, key: '1m' },
    { label: '3 Months', price: product.price3m || 0, key: '3m' },
    { label: '6 Months', price: product.price6m || 0, key: '6m' },
    { label: '1 Year', price: product.price1y || 0, key: '1y' },
  ].filter((t) => t.price > 0)

  const [selTier, setSelTier] = useState(0)
  const activeTier = tiers[selTier] || tiers[0]
  const hasMultiTiers = tiers.length > 1

  const onToggleWishlist = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!user) {
      toast.info('Please sign in to save items', { description: 'Create an account to use your wishlist.' })
      router.push('/login')
      return
    }
    // Optimistic UI update
    toggleWishlist(product.id)
    try {
      if (isWishlisted) {
        await fetch(`/api/wishlist?productId=${product.id}`, { method: 'DELETE' })
        toast.success('Removed from wishlist')
      } else {
        await fetch('/api/wishlist', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ productId: product.id }),
        })
        toast.success('Added to wishlist', { description: product.name })
      }
    } catch {
      // Revert on error
      toggleWishlist(product.id)
      toast.error('Failed to update wishlist')
    }
  }

  const badgeClass = TYPE_BADGE_STYLES[product.type] || 'bg-slate-500/10 text-slate-600 dark:text-slate-300 ring-slate-500/20'

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.04, 0.3) }}
      className="group relative flex flex-col overflow-hidden rounded-2xl pb-glass pb-lift"
    >
      {/* Image */}
      <Link href={`#`} className="relative block aspect-[4/3] overflow-hidden">
        <img
          src={cover}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />

        {/* Badges */}
        <div className="absolute left-2 top-2 flex flex-wrap gap-1">
          <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset', badgeClass)}>
            {product.type}
          </span>
          {showTrendingBadge && (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-red-500/90 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
              <Flame className="h-2.5 w-2.5" /> Trending
            </span>
          )}
          {hasDiscount && (
            <span className="inline-flex items-center rounded-full bg-orange-500/90 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
              -{discountPct}%
            </span>
          )}
        </div>

        {/* Wishlist heart button */}
        <button
          onClick={onToggleWishlist}
          className={cn(
            'absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-sm transition-all',
            isWishlisted
              ? 'bg-red-500 text-white shadow-lg'
              : 'bg-black/30 text-white hover:bg-red-500 hover:scale-110',
          )}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          title={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
        >
          <Heart className={cn('h-4 w-4', isWishlisted && 'fill-white')} />
        </button>
      </Link>

      {/* Body */}
      <div className="flex flex-1 flex-col p-3">
        {product.brand && (
          <p className="truncate text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            {product.brand}
          </p>
        )}
        <Link href={`#`} className="mt-0.5 line-clamp-2 text-sm font-semibold text-foreground hover:text-primary">
          {product.name}
        </Link>

        <div className="mt-2 flex items-center justify-between gap-2">
          <Stars rating={product.rating} count={product.reviewCount} />
          {(product.salesCount ?? 0) > 0 && (
            <span className="inline-flex items-center gap-0.5 text-[10px] text-muted-foreground">
              <TrendingUp className="h-2.5 w-2.5" />
              {product.salesCount} sold
            </span>
          )}
        </div>

        {/* Price tier dropdown + live price */}
        {activeTier ? (
          <div className="mt-3 space-y-2">
            {/* Live price display */}
            <div className="flex items-baseline justify-between gap-2 rounded-lg bg-muted/40 px-2.5 py-1.5">
              <div className="flex items-baseline gap-1.5">
                <span className="text-base font-bold text-foreground pb-count">{formatPKR(activeTier.price)}</span>
                {hasDiscount && (
                  <span className="text-[11px] text-muted-foreground line-through">{formatPKR(product.comparePrice!)}</span>
                )}
              </div>
              <span className="text-[10px] font-medium text-muted-foreground">{activeTier.label}</span>
            </div>

            {/* Duration dropdown */}
            {hasMultiTiers ? (
              <Select
                value={String(selTier)}
                onValueChange={(v) => setSelTier(Number(v))}
              >
                <SelectTrigger className="h-9 w-full rounded-lg border-border bg-background/60 text-xs">
                  <SelectValue placeholder="Select duration" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel className="text-[10px] uppercase">Select duration &amp; price</SelectLabel>
                    {tiers.map((t, i) => (
                      <SelectItem key={t.key} value={String(i)} className="text-xs">
                        <span className="flex w-full items-center justify-between gap-3">
                          <span className="font-medium">{t.label}</span>
                          <span className="font-bold text-primary pb-count">{formatPKR(t.price)}</span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            ) : (
              <div className="flex h-9 items-center justify-center rounded-lg border border-dashed border-border bg-background/40 text-[11px] font-medium text-muted-foreground">
                {activeTier.label} · fixed price
              </div>
            )}
          </div>
        ) : null}

        {/* Action buttons */}
        <div className="mt-2.5 flex items-center gap-2">
          <Button
            size="sm"
            onClick={onAddToCart}
            className="h-8 flex-1 gap-1 rounded-lg border border-border bg-background/60 text-xs font-semibold text-foreground hover:bg-accent"
            variant="outline"
          >
            <ShoppingCart className="h-3.5 w-3.5" />
            Add to Cart
          </Button>
          <Button
            size="sm"
            onClick={() => activeTier && onBuyNow(activeTier.label, activeTier.price)}
            className="h-8 flex-1 gap-1 rounded-lg pb-gradient-brand text-xs font-semibold shadow-md hover:opacity-95"
          >
            Buy Now
          </Button>
        </div>
      </div>
    </motion.div>
  )
}

export function ProductCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-2xl pb-glass">
      <div className="aspect-[4/3] w-full bg-muted pb-shimmer" />
      <div className="space-y-2 p-3">
        <div className="h-3 w-1/3 rounded bg-muted pb-shimmer" />
        <div className="h-4 w-5/6 rounded bg-muted pb-shimmer" />
        <div className="h-3 w-1/2 rounded bg-muted pb-shimmer" />
        <div className="flex items-center justify-between pt-2">
          <div className="h-5 w-20 rounded bg-muted pb-shimmer" />
          <div className="h-8 w-16 rounded-full bg-muted pb-shimmer" />
        </div>
      </div>
    </div>
  )
}

export function ProductCardGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </>
  )
}

export { Badge }
