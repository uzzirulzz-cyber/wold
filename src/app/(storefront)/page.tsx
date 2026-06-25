'use client'

import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Sparkles, ArrowRight, Gamepad2, Brain, CheckCircle2, X } from 'lucide-react'
import Link from 'next/link'
import { useSearchParams, useRouter } from 'next/navigation'
import { Suspense, useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { SectionRenderer, type StorefrontSection } from '@/components/storefront/section-renderer'
import { ProductCard } from '@/components/storefront/product-card'
import type { StorefrontProduct } from '@/components/storefront/product-card'

type HomepageData = {
  sections: StorefrontSection[]
  featured: StorefrontProduct[]
  trending: StorefrontProduct[]
  products: StorefrontProduct[]
  categories: { id: string; name: string; type: string; icon?: string | null; productCount?: number }[]
  error?: string
}

function OrderSuccessBanner() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const orderId = searchParams.get('orderId')
  const status = searchParams.get('status')
  const shouldShow = Boolean(orderId && status === 'success')
  const [show, setShow] = useState(shouldShow)

  useEffect(() => {
    if (!shouldShow) return
    // Auto-hide after 12 seconds
    const t = setTimeout(() => setShow(false), 12000)
    // Clean the URL (remove query params) after showing
    const t2 = setTimeout(() => router.replace('/'), 13000)
    return () => { clearTimeout(t); clearTimeout(t2) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shouldShow, router])

  if (!show || !orderId || status !== 'success') return null

  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="fixed left-1/2 top-4 z-50 w-[95%] max-w-lg -translate-x-1/2"
    >
      <div className="flex items-center gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/95 p-4 text-white shadow-2xl backdrop-blur">
        <CheckCircle2 className="h-8 w-8 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold">Payment Successful!</p>
          <p className="text-xs text-white/90">
            Order ID: <span className="font-mono font-bold">{orderId}</span> — check your email for details.
          </p>
        </div>
        <button
          onClick={() => { setShow(false); router.replace('/') }}
          className="shrink-0 rounded-lg p-1 text-white/80 transition hover:bg-white/20 hover:text-white"
          aria-label="Dismiss"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </motion.div>
  )
}

export default function StorefrontHomepage() {
  const { data, isLoading, isError } = useQuery<HomepageData>({
    queryKey: ['storefront-homepage'],
    queryFn: () => fetch('/api/storefront/homepage').then((r) => r.json()),
  })

  const sections = data?.sections ?? []
  const hasSections = sections.length > 0
  const hasProducts = (data?.products?.length ?? 0) > 0 || (data?.featured?.length ?? 0) > 0

  return (
    <>
      <Suspense fallback={null}>
        <OrderSuccessBanner />
      </Suspense>

      {isLoading && <HomepageSkeleton />}

      {!isLoading && isError && (
        <div className="mx-auto max-w-2xl px-4 py-20 text-center">
          <div className="rounded-2xl border border-dashed border-border p-10">
            <p className="text-lg font-semibold text-foreground">Something went wrong</p>
            <p className="mt-2 text-sm text-muted-foreground">
              We couldn&apos;t load the storefront. Please try again later.
            </p>
          </div>
        </div>
      )}

      {/* Show sections if they exist, otherwise show products directly */}
      {!isLoading && !isError && hasSections && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          {sections.map((section, i) => (
            <SectionRenderer
              key={section.id || i}
              section={section}
              data={{
                featured: data?.featured,
                trending: data?.trending,
                products: data?.products,
                categories: data?.categories,
              }}
              index={i}
            />
          ))}

          {/* Fallback CTA strip if no hero was rendered */}
          {!sections.some((s) => s.type === 'hero') && (
            <section className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
              <div className="grid gap-4 sm:grid-cols-2">
                <FallbackCTA
                  icon={Gamepad2}
                  title="Explore Games"
                  subtitle="Top game keys, instant delivery"
                  href="/games"
                  gradient="pb-gradient-brand"
                />
                <FallbackCTA
                  icon={Brain}
                  title="AI Tools"
                  subtitle="ChatGPT, Midjourney, Claude & more"
                  href="/aitools"
                  gradient="pb-gradient-blue"
                />
              </div>
            </section>
          )}
        </motion.div>
      )}

      {/* Fallback: no sections configured but products exist — show products directly */}
      {!isLoading && !isError && !hasSections && hasProducts && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
          {/* Hero banner */}
          <section className="relative overflow-hidden pb-glass border-b border-border/60">
            <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 text-center">
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl pb-gradient-brand shadow-xl">
                  <Gamepad2 className="h-8 w-8 text-navy" />
                </div>
                <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                  Welcome to <span className="pb-gradient-text">Playbeat.Digital</span>
                </h1>
                <p className="mt-2 text-sm text-muted-foreground">
                  Pakistan&apos;s premier digital marketplace — instant delivery, best prices in PKR
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-3">
                  <Link href="/games"><Button className="pb-gradient-brand">Browse Games</Button></Link>
                  <Link href="/aitools"><Button variant="outline">AI Tools</Button></Link>
                </div>
              </motion.div>
            </div>
          </section>

          {/* Featured products */}
          {(data?.featured?.length ?? 0) > 0 && (
            <section className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
              <h2 className="mb-4 text-xl font-bold">Featured Products</h2>
              <div className="grid grid-cols-1 gap-4 xs:grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {data?.featured?.slice(0, 8).map((p, i) => (
                  <ProductCard key={p.id} product={p} index={i} />
                ))}
              </div>
            </section>
          )}

          {/* All products */}
          {(data?.products?.length ?? 0) > 0 && (
            <section className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
              <h2 className="mb-4 text-xl font-bold">All Products</h2>
              <div className="grid grid-cols-1 gap-4 xs:grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {data?.products?.map((p, i) => (
                  <ProductCard key={p.id} product={p} index={i} />
                ))}
              </div>
            </section>
          )}
        </motion.div>
      )}

      {/* True empty state — no sections AND no products */}
      {!isLoading && !isError && !hasSections && !hasProducts && <ComingSoon />}
    </>
  )
}

function FallbackCTA({
  icon: Icon, title, subtitle, href, gradient,
}: { icon: any; title: string; subtitle: string; href: string; gradient: string }) {
  return (
    <Link href={href}>
      <motion.div
        whileHover={{ y: -3 }}
        className={`relative overflow-hidden rounded-2xl ${gradient} p-6 text-white shadow-lg`}
      >
        <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/15 blur-2xl" />
        <div className="relative flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/20 backdrop-blur">
            <Icon className="h-6 w-6" />
          </div>
          <div className="flex-1">
            <p className="text-lg font-bold">{title}</p>
            <p className="text-sm text-white/85">{subtitle}</p>
          </div>
          <ArrowRight className="h-5 w-5 opacity-80" />
        </div>
      </motion.div>
    </Link>
  )
}

function ComingSoon() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-3xl flex-col items-center justify-center px-4 py-16 text-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 18 }}
        className="mb-6 flex h-20 w-20 items-center justify-center rounded-3xl pb-gradient-brand text-white shadow-xl"
      >
        <Sparkles className="h-10 w-10" />
      </motion.div>
      <motion.h1
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl"
      >
        <span className="pb-gradient-text">Playbeat.Digital</span>
      </motion.h1>
      <motion.p
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="mt-3 max-w-md text-muted-foreground"
      >
        Our storefront is being prepared. While we set up, browse our games and AI tools catalogs directly.
      </motion.p>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="mt-6 flex flex-wrap items-center justify-center gap-3"
      >
        <Link href="/games">
          <Button className="gap-2 rounded-full pb-gradient-brand text-white shadow-md">
            <Gamepad2 className="h-4 w-4" />
            Browse Games
          </Button>
        </Link>
        <Link href="/aitools">
          <Button variant="outline" className="gap-2 rounded-full">
            <Brain className="h-4 w-4" />
            Browse AI Tools
          </Button>
        </Link>
      </motion.div>
    </div>
  )
}

function HomepageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Hero skeleton */}
      <div className="mb-8 h-64 w-full rounded-3xl bg-muted pb-shimmer sm:h-80" />
      {/* Section header skeleton */}
      <div className="mb-4 flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-muted pb-shimmer" />
        <div className="space-y-2">
          <div className="h-5 w-40 rounded bg-muted pb-shimmer" />
          <div className="h-3 w-32 rounded bg-muted pb-shimmer" />
        </div>
      </div>
      {/* Product grid skeleton */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="overflow-hidden rounded-2xl border border-border/60">
            <div className="aspect-[4/3] w-full bg-muted pb-shimmer" />
            <div className="space-y-2 p-3">
              <div className="h-3 w-1/3 rounded bg-muted pb-shimmer" />
              <div className="h-4 w-5/6 rounded bg-muted pb-shimmer" />
              <div className="h-5 w-20 rounded bg-muted pb-shimmer" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

