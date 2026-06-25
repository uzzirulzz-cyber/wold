'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  Bell, Navigation, Sparkles, Star, Flame, Trophy, Zap, Grid3x3, Quote, HelpCircle,
  Image as ImageIcon, Layers, MousePointerClick, ArrowRight, Gamepad2, Brain, Gift,
  Tag, ChevronRight,
} from 'lucide-react'
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ProductCard, type StorefrontProduct } from '@/components/storefront/product-card'
import { formatPKR } from '@/lib/currency'
import { cn } from '@/lib/utils'

export type StorefrontSection = {
  id: string
  type: string
  label?: string
  icon?: any
  gradient?: string
  visible?: boolean
  title?: string
  subtitle?: string
  buttonText?: string
  bgColor?: string
  imageUrl?: string
  image2Url?: string
  productCount?: number
  items?: { q: string; a: string }[]
}

type StorefrontData = {
  featured?: StorefrontProduct[]
  trending?: StorefrontProduct[]
  products?: StorefrontProduct[]
  categories?: { id: string; name: string; type: string; icon?: string | null; productCount?: number }[]
}

// Helper to convert hex bg color → gradient style
function bgGradient(hex?: string) {
  if (!hex) return undefined
  return `linear-gradient(120deg, ${hex} 0%, rgba(0,0,0,0))`
}

const TYPE_TO_LISTING: Record<string, string> = {
  Games: '/games',
  'AI Tools': '/aitools',
}

const CATEGORY_ICON: Record<string, any> = {
  Games: Gamepad2,
  'AI Tools': Brain,
  'Gift Cards': Gift,
  Software: Sparkles,
  Subscriptions: Tag,
  default: Grid3x3,
}

function SectionShell({
  title,
  subtitle,
  icon: Icon,
  action,
  children,
  className,
  id,
}: {
  title?: string
  subtitle?: string
  icon?: any
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
  id?: string
}) {
  return (
    <section id={id} className={cn('mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8', className)}>
      {(title || action) && (
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-center gap-3">
            {Icon && (
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                whileInView={{ scale: 1, opacity: 1 }}
                viewport={{ once: true }}
                className="flex h-10 w-10 items-center justify-center rounded-xl pb-gradient-brand text-white shadow-md"
              >
                <Icon className="h-5 w-5" />
              </motion.div>
            )}
            <div>
              {title && (
                <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">{title}</h2>
              )}
              {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
            </div>
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

/* ---------- Announcement bar ---------- */
function AnnouncementSection({ section }: { section: StorefrontSection }) {
  const text = section.title || section.label || ''
  if (!text) return null
  return (
    <div className="pb-gradient-brand text-white">
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-2 px-4 py-2 text-center text-xs font-medium sm:text-sm">
        <Bell className="h-3.5 w-3.5 shrink-0" />
        <span className="line-clamp-1">{text}</span>
      </div>
    </div>
  )
}

/* ---------- Navigation strip ---------- */
function NavigationSection({ section }: { section: StorefrontSection }) {
  const links = [
    { label: 'Home', href: '/', icon: ArrowRight },
    { label: 'Games', href: '/games', icon: Gamepad2 },
    { label: 'AI Tools', href: '/aitools', icon: Brain },
    { label: 'Deals', href: '/games', icon: Zap },
  ]
  return (
    <SectionShell title={section.title} subtitle={section.subtitle} icon={Navigation}>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {links.map((l) => (
          <Link
            key={l.label}
            href={l.href}
            className="group flex items-center justify-between rounded-xl pb-glass px-4 py-3 pb-lift"
          >
            <span className="flex items-center gap-2 text-sm font-medium text-foreground">
              <l.icon className="h-4 w-4 text-primary" />
              {l.label}
            </span>
            <ChevronRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
          </Link>
        ))}
      </div>
    </SectionShell>
  )
}

/* ---------- Hero ---------- */
function HeroSection({ section }: { section: StorefrontSection }) {
  const bgImg = section.imageUrl || ''
  const featImg = section.image2Url || section.imageUrl || ''
  const hasBg = Boolean(bgImg)
  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative overflow-hidden rounded-3xl border border-border/60"
        style={hasBg ? undefined : { background: bgGradient(section.bgColor) || 'linear-gradient(120deg,#ef4444,#f97316)' }}
      >
        {/* Full-bleed background image with cinematic gradient overlay */}
        {hasBg && (
          <>
            <img
              src={bgImg}
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
            />
            {/* Multi-stop gradient overlay: dark on left for text legibility, fades right */}
            <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/70 to-black/30" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />
            {/* Subtle brand tint at top */}
            <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-red-500 via-orange-500 to-yellow-500" />
          </>
        )}

        {/* Decorative blobs (only when no bg image) */}
        {!hasBg && (
          <>
            <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-orange-500/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-20 -left-16 h-64 w-64 rounded-full bg-blue-500/20 blur-3xl" />
          </>
        )}

        <div className="relative grid items-center gap-6 p-8 sm:p-12 lg:grid-cols-2">
          <div className="space-y-5">
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white ring-1 ring-inset ring-white/20 backdrop-blur"
            >
              <Sparkles className="h-3 w-3" />
              {section.label || 'Featured'}
            </motion.div>
            <motion.h1
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="text-3xl font-extrabold leading-tight tracking-tight text-white drop-shadow-lg sm:text-4xl lg:text-5xl"
            >
              {section.title || 'Mega Sale'}
            </motion.h1>
            {section.subtitle && (
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="max-w-md text-sm text-white/90 drop-shadow sm:text-base"
              >
                {section.subtitle}
              </motion.p>
            )}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
              className="flex flex-wrap items-center gap-3"
            >
              <Link href="/games">
                <Button
                  size="lg"
                  className="gap-2 rounded-full bg-white text-foreground shadow-lg transition hover:scale-105 hover:bg-white/90"
                >
                  {section.buttonText || 'Shop Now'}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/aitools">
                <Button
                  size="lg"
                  variant="outline"
                  className="gap-2 rounded-full border-white/40 bg-white/10 text-white backdrop-blur hover:bg-white/20"
                >
                  <Brain className="h-4 w-4" />
                  Browse AI Tools
                </Button>
              </Link>
            </motion.div>

            {/* Trust badges row */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="flex flex-wrap items-center gap-4 pt-2 text-white/80"
            >
              <span className="flex items-center gap-1.5 text-xs">
                <Zap className="h-3.5 w-3.5 text-yellow-400" /> Instant Delivery
              </span>
              <span className="flex items-center gap-1.5 text-xs">
                <Star className="h-3.5 w-3.5 text-yellow-400" /> 4.9/5 (12k+)
              </span>
              <span className="flex items-center gap-1.5 text-xs">
                <Gamepad2 className="h-3.5 w-3.5 text-orange-400" /> 38+ Products
              </span>
            </motion.div>
          </div>

          {/* Hero featured image cluster */}
          <div className="relative hidden lg:block">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3, type: 'spring', stiffness: 100 }}
              className="relative mx-auto aspect-square w-full max-w-md"
            >
              <div className="absolute inset-0 rounded-3xl bg-white/15 backdrop-blur-sm ring-1 ring-inset ring-white/25" />
              <img
                src={featImg}
                alt=""
                className="relative h-full w-full rounded-3xl object-cover shadow-2xl"
              />
              {/* Glow ring behind */}
              <div className="absolute -inset-2 -z-10 rounded-3xl bg-gradient-to-br from-red-500/40 via-orange-500/30 to-yellow-500/40 blur-2xl" />

              <div className="absolute -bottom-4 -left-4 rounded-2xl bg-white p-3 shadow-xl">
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl pb-gradient-brand text-white">
                    <Zap className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-foreground">Instant Delivery</p>
                    <p className="text-[10px] text-muted-foreground">Within 60 seconds</p>
                  </div>
                </div>
              </div>
              <div className="absolute -right-4 top-6 rounded-2xl bg-white p-3 shadow-xl">
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500 text-white">
                    <Star className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-foreground">4.9 / 5</p>
                    <p className="text-[10px] text-muted-foreground">12k+ reviews</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </motion.div>
    </section>
  )
}

/* ---------- Most Wanted (pinned at top with banner + live ticker) ---------- */
function MostWantedSection({ section, data }: { section: StorefrontSection; data: StorefrontData }) {
  // Most-wanted product keywords (Netflix, Disney+, Prime Video, Spotify, YouTube, ChatGPT, Canva, etc.)
  const mostWantedKeywords = [
    'netflix', 'disney', 'prime video', 'spotify', 'youtube', 'chatgpt', 'canva',
    'crunchyroll', 'apple music', 'apple tv', 'paramount', 'max premium', 'hbo',
  ]
  const allProducts = [...(data.trending || []), ...(data.featured || []), ...(data.products || [])]
  const seen = new Set<string>()
  const hotProducts = allProducts.filter((p) => {
    if (seen.has(p.id)) return false
    const name = p.name.toLowerCase()
    if (mostWantedKeywords.some((kw) => name.includes(kw))) {
      seen.add(p.id)
      return true
    }
    return false
  }).slice(0, section.productCount || 8)

  if (hotProducts.length === 0) return null

  // Live ticker items — hottest products with prices
  const tickerItems = hotProducts.map((p) => ({
    name: p.name,
    price: p.price,
    sales: p.salesCount || 0,
  }))

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* === Banner === */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative overflow-hidden rounded-2xl border-2 border-red-500/30"
      >
        {/* Gradient background */}
        <div className="absolute inset-0 bg-gradient-to-r from-red-600 via-orange-500 to-yellow-500" />
        {/* Decorative pattern */}
        <div className="pointer-events-none absolute inset-0 opacity-20" style={{
          backgroundImage: 'radial-gradient(circle at 20% 50%, white 1px, transparent 1px), radial-gradient(circle at 80% 50%, white 1px, transparent 1px)',
          backgroundSize: '30px 30px',
        }} />
        {/* Glow blobs */}
        <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-yellow-300/30 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-8 -left-8 h-32 w-32 rounded-full bg-red-400/30 blur-2xl" />

        <div className="relative flex items-center justify-between gap-4 p-4 sm:p-5">
          <div className="flex items-center gap-3">
            {/* Flame icon with pulse */}
            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm ring-2 ring-white/30">
              <Flame className="h-6 w-6 text-white" />
              <span className="absolute -right-1 -top-1 flex h-4 w-4">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-yellow-300 opacity-75" />
                <span className="relative inline-flex h-4 w-4 rounded-full bg-yellow-400" />
              </span>
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-white drop-shadow sm:text-xl">
                {section.title || 'Most Wanted — Popular & Hot'}
              </h2>
              <p className="text-xs text-white/90 drop-shadow sm:text-sm">
                {section.subtitle || '🔥 Fastest-moving subscriptions worldwide — pinned at top'}
              </p>
            </div>
          </div>
          {/* Live badge */}
          <div className="hidden shrink-0 items-center gap-1.5 rounded-full bg-white/20 px-3 py-1.5 text-xs font-bold text-white backdrop-blur-sm ring-1 ring-white/30 sm:flex">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            LIVE
          </div>
        </div>
      </motion.div>

      {/* === Live Ticker (scrolling marquee) === */}
      <div className="relative mt-2 overflow-hidden rounded-xl border border-border bg-muted/40">
        {/* Gradient fades on edges */}
        <div className="pointer-events-none absolute left-0 top-0 z-10 h-full w-12 bg-gradient-to-r from-background to-transparent" />
        <div className="pointer-events-none absolute right-0 top-0 z-10 h-full w-12 bg-gradient-to-l from-background to-transparent" />
        <div className="flex items-center gap-2 py-2">
          <span className="ml-3 flex shrink-0 items-center gap-1 rounded-full bg-red-500/10 px-2.5 py-1 text-[10px] font-bold uppercase text-red-600 dark:text-red-400">
            <Flame className="h-3 w-3" /> Hot
          </span>
          <div className="flex animate-marquee gap-8 whitespace-nowrap pl-4">
            {[...tickerItems, ...tickerItems, ...tickerItems].map((item, i) => (
              <span key={i} className="inline-flex items-center gap-2 text-xs font-medium text-foreground">
                <span className="text-muted-foreground">{item.name}</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">Rs {item.price.toLocaleString()}</span>
                {item.sales > 0 && (
                  <span className="text-[10px] text-muted-foreground">{item.sales} sold</span>
                )}
                <span className="text-red-500">•</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* === Product Grid === */}
      <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {hotProducts.map((p, i) => (
          <ProductCard key={p.id} product={p} index={i} showTrendingBadge />
        ))}
      </div>
    </section>
  )
}

/* ---------- Trending Worldwide (streaming apps) ---------- */
function TrendingWorldwideSection({ section, data }: { section: StorefrontSection; data: StorefrontData }) {
  // Filter trending products that are streaming-related (Netflix, Prime Video, Disney+, etc.)
  const streamingKeywords = ['netflix', 'prime video', 'disney', 'hbo', 'crunchyroll', 'spotify', 'youtube', 'ullu', 'chaupal', 'amazon prime']
  const allProducts = [...(data.trending || []), ...(data.products || []), ...(data.featured || [])]
  const seen = new Set<string>()
  const streamingProducts = allProducts.filter((p) => {
    if (seen.has(p.id)) return false
    const name = p.name.toLowerCase()
    if (streamingKeywords.some((kw) => name.includes(kw))) {
      seen.add(p.id)
      return true
    }
    return false
  }).slice(0, section.productCount || 8)

  if (streamingProducts.length === 0) return null

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Section header with gradient banner */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-6 overflow-hidden rounded-2xl border border-border/60 pb-glass"
      >
        <div className="relative bg-gradient-to-r from-red-500/10 via-orange-500/10 to-yellow-500/10 p-6">
          <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-red-500/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-12 -left-12 h-40 w-40 rounded-full bg-yellow-500/15 blur-3xl" />
          <div className="relative flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-red-500 via-orange-500 to-yellow-500 text-white shadow-lg">
              <Flame className="h-6 w-6" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">
                {section.title || 'Trending Worldwide'}
              </h2>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {section.subtitle || 'Popular streaming apps loved by millions worldwide'}
              </p>
            </div>
            {/* Globe icon indicating worldwide */}
            <div className="hidden shrink-0 items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 sm:flex">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              Live Worldwide
            </div>
          </div>
        </div>
      </motion.div>

      {/* Product grid */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {streamingProducts.map((p, i) => (
          <ProductCard key={p.id} product={p} index={i} showTrendingBadge />
        ))}
      </div>
    </section>
  )
}

/* ---------- Product grid (featured / trending / bestvalue / flash / sliders / popups) ---------- */
function ProductGridSection({
  section,
  products,
  icon: Icon,
  defaultTitle,
  badge,
  accent,
}: {
  section: StorefrontSection
  products: StorefrontProduct[]
  icon: any
  defaultTitle: string
  badge?: string
  accent?: string
}) {
  const limit = section.productCount && section.productCount > 0 ? section.productCount : 8
  const items = products.slice(0, limit)

  return (
    <SectionShell
      title={section.title || defaultTitle}
      subtitle={section.subtitle}
      icon={Icon}
      action={
        <Link href="/games" className="hidden sm:block">
          <Button variant="ghost" size="sm" className="gap-1 text-muted-foreground hover:text-foreground">
            View all <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </Link>
      }
    >
      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          No products available yet. Check back soon!
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 xs:grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {items.map((p, i) => (
            <ProductCard
              key={p.id}
              product={p}
              index={i}
              showTrendingBadge={badge === 'trending'}
            />
          ))}
        </div>
      )}
    </SectionShell>
  )
}

/* ---------- Categories ---------- */
function CategoriesSection({ section, categories }: { section: StorefrontSection; categories: StorefrontData['categories'] }) {
  const cats = categories && categories.length > 0 ? categories : [
    { id: '1', name: 'PC Games', type: 'Games', productCount: 124 },
    { id: '2', name: 'Console Games', type: 'Games', productCount: 87 },
    { id: '3', name: 'AI Tools', type: 'AI Tools', productCount: 56 },
    { id: '4', name: 'Gift Cards', type: 'Gift Cards', productCount: 92 },
    { id: '5', name: 'Software', type: 'Software', productCount: 64 },
    { id: '6', name: 'Subscriptions', type: 'Subscriptions', productCount: 41 },
  ]
  return (
    <SectionShell title={section.title || 'Shop by Category'} subtitle={section.subtitle} icon={Grid3x3}>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {cats.map((c, i) => {
          const Icon = CATEGORY_ICON[c.type] || CATEGORY_ICON.default
          const href = TYPE_TO_LISTING[c.type] || '/games'
          return (
            <motion.div
              key={c.id}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: Math.min(i * 0.05, 0.3) }}
            >
              <Link
                href={href}
                className="group flex flex-col items-center gap-2 rounded-2xl pb-glass p-4 pb-lift text-center"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl pb-gradient-brand text-white shadow-md transition-transform group-hover:scale-110">
                  <Icon className="h-6 w-6" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">{c.name}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {(c.productCount ?? 0).toLocaleString()} items
                  </p>
                </div>
              </Link>
            </motion.div>
          )
        })}
      </div>
    </SectionShell>
  )
}

/* ---------- Testimonials ---------- */
function TestimonialsSection({ section }: { section: StorefrontSection }) {
  const mock = [
    { name: 'Ahmed Raza', role: 'Gamer', text: 'Got my Cyberpunk 2077 key within 30 seconds. Best service in Pakistan!', rating: 5, initial: 'A' },
    { name: 'Fatima Khan', role: 'Designer', text: 'Midjourney subscription activated instantly. Customer support is excellent.', rating: 5, initial: 'F' },
    { name: 'Bilal Ahmed', role: 'Developer', text: 'Bought ChatGPT Plus at unbeatable price. Trustworthy and fast delivery.', rating: 5, initial: 'B' },
  ]
  return (
    <SectionShell title={section.title || 'What Our Customers Say'} subtitle={section.subtitle} icon={Quote}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {mock.map((t, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.1 }}
            className="rounded-2xl pb-glass p-5 pb-lift"
          >
            <div className="mb-3 flex items-center gap-0.5">
              {Array.from({ length: 5 }).map((_, j) => (
                <Star key={j} className={cn('h-4 w-4', j < t.rating ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/30')} />
              ))}
            </div>
            <p className="text-sm leading-relaxed text-foreground/90">&ldquo;{t.text}&rdquo;</p>
            <div className="mt-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full pb-gradient-brand text-sm font-bold text-white">
                {t.initial}
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">{t.name}</p>
                <p className="text-xs text-muted-foreground">{t.role}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </SectionShell>
  )
}

/* ---------- FAQ ---------- */
function FaqSection({ section }: { section: StorefrontSection }) {
  const items = section.items && section.items.length > 0
    ? section.items
    : [
        { q: 'How do I receive my key?', a: 'Keys are emailed instantly after payment confirmation — usually within 60 seconds.' },
        { q: 'Are keys legitimate?', a: 'Yes — all keys are sourced from authorized distributors and verified before delivery.' },
        { q: 'What payment methods do you accept?', a: 'We accept JazzCash, Easypaisa, Stripe (cards), PayPal, and bank transfer.' },
        { q: 'Do you offer refunds?', a: 'Yes, we offer refunds for unused keys within 14 days. See our refund policy for details.' },
      ]
  return (
    <SectionShell title={section.title || 'Frequently Asked Questions'} subtitle={section.subtitle} icon={HelpCircle}>
      <div className="mx-auto max-w-3xl">
        <Accordion type="single" collapsible className="space-y-2">
          {items.map((item, i) => (
            <AccordionItem
              key={i}
              value={`item-${i}`}
              className="overflow-hidden rounded-xl border border-border/60 pb-glass px-4"
            >
              <AccordionTrigger className="py-4 text-left text-sm font-semibold text-foreground hover:no-underline">
                {item.q}
              </AccordionTrigger>
              <AccordionContent className="pb-4 text-sm leading-relaxed text-muted-foreground">
                {item.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </SectionShell>
  )
}

/* ---------- Promo strip ---------- */
function PromoSection({ section }: { section: StorefrontSection }) {
  return (
    <SectionShell>
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true }}
        className="relative overflow-hidden rounded-2xl pb-gradient-blue p-6 text-white sm:p-8"
      >
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/15 blur-2xl" />
        <div className="relative flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/20 backdrop-blur">
              <Sparkles className="h-6 w-6" />
            </div>
            <div>
              <p className="text-lg font-bold sm:text-xl">{section.title || 'Limited Time Offer'}</p>
              {section.subtitle && <p className="text-sm text-white/85">{section.subtitle}</p>}
            </div>
          </div>
          <Link href="/games">
            <Button className="gap-2 rounded-full bg-white text-blue-600 hover:bg-white/90">
              {section.buttonText || 'Grab Deal'}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </motion.div>
    </SectionShell>
  )
}

/* ---------- Footer section (skip — layout already renders footer) ---------- */
function FooterSection() {
  return null
}

/* ---------- Section dispatcher ---------- */
export function SectionRenderer({
  section,
  data,
  index = 0,
}: {
  section: StorefrontSection
  data: StorefrontData
  index?: number
}) {
  if (section.visible === false) return null

  switch (section.type) {
    case 'announcement':
      return <AnnouncementSection section={section} />
    case 'most-wanted':
      return <MostWantedSection section={section} data={data} />
    case 'navigation':
      return <NavigationSection section={section} />
    case 'hero':
      return <HeroSection section={section} />
    case 'trending-worldwide':
      return <TrendingWorldwideSection section={section} data={data} />
    case 'featured':
      return (
        <ProductGridSection
          section={section}
          products={data.featured || []}
          icon={Star}
          defaultTitle="Featured Products"
          badge="featured"
        />
      )
    case 'trending':
      return (
        <ProductGridSection
          section={section}
          products={data.trending || []}
          icon={Flame}
          defaultTitle="Trending Now"
          badge="trending"
        />
      )
    case 'bestvalue':
      return (
        <ProductGridSection
          section={section}
          products={data.products || []}
          icon={Trophy}
          defaultTitle="Best Value Picks"
        />
      )
    case 'flash':
      return (
        <ProductGridSection
          section={section}
          products={data.products || []}
          icon={Zap}
          defaultTitle="Flash Deals"
        />
      )
    case 'sliders':
      return (
        <ProductGridSection
          section={section}
          products={data.products || []}
          icon={Layers}
          defaultTitle="Recommended For You"
        />
      )
    case 'popups':
      return (
        <ProductGridSection
          section={section}
          products={data.featured || []}
          icon={MousePointerClick}
          defaultTitle="Editor&apos;s Picks"
        />
      )
    case 'categories':
      return <CategoriesSection section={section} categories={data.categories} />
    case 'testimonials':
      return <TestimonialsSection section={section} />
    case 'faq':
      return <FaqSection section={section} />
    case 'promo':
      return <PromoSection section={section} />
    case 'footer':
      return <FooterSection />
    default:
      // Unknown section type — skip silently
      return null
  }
}
