'use client'

import { useMemo, useState, type FormEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useRouter, useSearchParams } from 'next/navigation'
import { motion } from 'framer-motion'
import { Search, SlidersHorizontal, PackageOpen, Gamepad2, Brain, ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
  ProductCard, ProductCardGridSkeleton, type StorefrontProduct,
} from '@/components/storefront/product-card'

type SortKey = 'popular' | 'price-low' | 'price-high' | 'newest' | 'rating'

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'popular', label: 'Most Popular' },
  { value: 'price-low', label: 'Price: Low → High' },
  { value: 'price-high', label: 'Price: High → Low' },
  { value: 'newest', label: 'Newest Arrivals' },
  { value: 'rating', label: 'Top Rated' },
]

export function ProductListing({
  type,
  filter,
  title,
  subtitle,
  icon: Icon,
  gradient = 'pb-gradient-brand',
}: {
  type?: string
  filter?: 'featured' | 'trending'
  title: string
  subtitle: string
  icon: any
  gradient?: string
}) {
  const router = useRouter()
  const searchParams = useSearchParams()

  const initialSearch = searchParams.get('search') || ''
  const initialSort = (searchParams.get('sort') as SortKey) || 'popular'

  const [search, setSearch] = useState(initialSearch)
  const [sort, setSort] = useState<SortKey>(initialSort)
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch)

  // Debounce search input
  useMemo(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 350)
    return () => clearTimeout(t)
  }, [search])

  const qs = useMemo(() => {
    const p = new URLSearchParams()
    if (type) p.set('type', type)
    if (filter) p.set('filter', filter)
    p.set('sort', sort)
    if (debouncedSearch) p.set('search', debouncedSearch)
    return p.toString()
  }, [type, filter, sort, debouncedSearch])

  const { data, isLoading, isError } = useQuery<{ products: StorefrontProduct[] }>({
    queryKey: ['storefront-products', type, filter, sort, debouncedSearch],
    queryFn: () => fetch(`/api/storefront/products?${qs}`).then((r) => r.json()),
  })

  const products = data?.products ?? []
  const count = products.length

  const onSearchSubmit = (e: FormEvent) => {
    e.preventDefault()
    setDebouncedSearch(search)
    // Reflect in URL (no navigation, just query string)
    const p = new URLSearchParams(searchParams.toString())
    if (search) p.set('search', search)
    else p.delete('search')
    router.replace(`?${p.toString()}`, { scroll: false })
  }

  return (
    <div className="pb-app-bg min-h-screen">
      {/* Page header banner */}
      <div className="relative overflow-hidden border-b border-border/60 pb-glass">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-orange-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -left-20 -bottom-20 h-72 w-72 rounded-full bg-blue-500/15 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <Link
              href="/"
              className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to home
            </Link>
            <div className="flex items-center gap-3">
              <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${gradient} text-white shadow-lg`}>
                <Icon className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                  {title}
                </h1>
                <p className="text-sm text-muted-foreground">{subtitle}</p>
              </div>
            </div>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-background/60 px-3 py-1 text-xs font-medium text-muted-foreground ring-1 ring-inset ring-border">
              <PackageOpen className="h-3.5 w-3.5" />
              {isLoading ? 'Loading…' : `${count} ${count === 1 ? 'product' : 'products'} available`}
            </div>
          </motion.div>
        </div>
      </div>

      {/* Controls */}
      <div className="sticky top-16 z-30 border-b border-border/60 pb-glass">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <form onSubmit={onSearchSubmit} className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${title.toLowerCase()}…`}
              className="h-10 rounded-full border-border/60 bg-background/60 pl-10 pr-4 text-sm"
            />
          </form>
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-muted-foreground" />
            <Select value={sort} onValueChange={(v) => setSort(v as SortKey)}>
              <SelectTrigger className="h-10 w-full rounded-full bg-background/60 text-sm sm:w-[180px]">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                {SORT_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {isLoading ? (
          <div className="grid grid-cols-1 gap-4 xs:grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            <ProductCardGridSkeleton count={8} />
          </div>
        ) : isError ? (
          <div className="rounded-2xl border border-dashed border-border p-10 text-center">
            <p className="font-semibold text-foreground">Failed to load products</p>
            <p className="mt-1 text-sm text-muted-foreground">Please try again in a moment.</p>
          </div>
        ) : count === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border p-12 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
              <PackageOpen className="h-7 w-7" />
            </div>
            <div>
              <p className="font-semibold text-foreground">No products found</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {search
                  ? `No ${title.toLowerCase()} match "${search}". Try a different keyword.`
                  : `We're stocking up on ${title.toLowerCase()}. Check back soon!`}
              </p>
            </div>
            {search && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearch('')
                  setDebouncedSearch('')
                  router.replace('?', { scroll: false })
                }}
              >
                Clear search
              </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 xs:grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {products.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export const ListingIcons = { Gamepad2, Brain }
