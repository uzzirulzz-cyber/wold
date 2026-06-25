'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Heart, ArrowLeft, PackageOpen } from 'lucide-react'
import { useCustomerAuth } from '@/lib/customer-auth'
import { ProductCard, type StorefrontProduct } from '@/components/storefront/product-card'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'

export default function WishlistPage() {
  const router = useRouter()
  const { user, loading } = useCustomerAuth()
  const qc = useQueryClient()

  useEffect(() => {
    if (!loading && !user) router.push('/login')
  }, [loading, user, router])

  const { data, isLoading } = useQuery<{ products: StorefrontProduct[] }>({
    queryKey: ['wishlist'],
    queryFn: () => fetch('/api/wishlist').then((r) => r.json()),
    enabled: !!user,
  })

  const products = data?.products || []

  if (loading || !user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
      </div>
    )
  }

  return (
    <div className="pb-app-bg min-h-[calc(100vh-4rem)]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <Link href="/" className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to home
          </Link>

          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-red-500 to-rose-500 text-white shadow-lg">
              <Heart className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">My Wishlist</h1>
              <p className="text-sm text-muted-foreground">
                {isLoading ? 'Loading...' : `${products.length} ${products.length === 1 ? 'item' : 'items'} saved`}
              </p>
            </div>
          </div>

          {isLoading ? (
            <div className="mt-8 grid grid-cols-1 gap-4 xs:grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-72 rounded-2xl bg-muted pb-shimmer" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="mt-8 flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-border p-16 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                <PackageOpen className="h-8 w-8" />
              </div>
              <div>
                <p className="font-semibold text-foreground">Your wishlist is empty</p>
                <p className="mt-1 text-sm text-muted-foreground">Tap the heart icon on any product to save it here.</p>
              </div>
              <Link href="/games">
                <Button className="pb-gradient-brand">Browse Products</Button>
              </Link>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-4 xs:grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {products.map((p, i) => (
                <ProductCard key={p.id} product={p} index={i} />
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  )
}
