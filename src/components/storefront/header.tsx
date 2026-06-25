'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState, useEffect, useRef, type FormEvent } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Gamepad2, Search, ShoppingCart, Menu, X, Heart, UserCircle, LogOut, UserPlus, LogIn, Smartphone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useCustomerAuth } from '@/lib/customer-auth'
import { useCart } from '@/lib/cart-store'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/games', label: 'Games' },
  { href: '/giftcards', label: 'Gift Cards' },
  { href: '/software', label: 'Software' },
  { href: '/aitools', label: 'AI Tools' },
  { href: '/subscriptions', label: 'Subscriptions' },
  { href: '/bestvalue', label: 'Best Value' },
  { href: '/trending', label: 'Trending' },
]

export function StorefrontHeader() {
  const pathname = usePathname()
  const router = useRouter()
  const { user, wishlist, loading, fetchMe, clearSession } = useCustomerAuth()
  const { count: cartCount, fetchCart } = useCart()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [q, setQ] = useState('')
  const tapCountRef = useRef<number[]>([])

  // Fetch current user + cart on mount
  useEffect(() => { fetchMe(); fetchCart() }, [fetchMe, fetchCart])

  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href))
  const wishlistCount = wishlist.length

  const onSearch = (e: FormEvent) => {
    e.preventDefault()
    if (!q.trim()) return
    router.push(`/games?search=${encodeURIComponent(q.trim())}`)
    setMobileOpen(false)
    setSearchOpen(false)
  }

  const onLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    clearSession()
    toast.success('Signed out')
    router.push('/')
  }

  const initials = user ? user.name.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase() : ''

  return (
    <header className="sticky top-0 z-50 w-full">
      <div className="pb-nav">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
          {/* Logo — tap 5x quickly to reveal admin login (hidden backdoor for PWA) */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              onClick={() => {
                const now = Date.now()
                const taps = tapCountRef.current
                if (now - taps[0] < 2000) {
                  tapCountRef.current = [...taps, now].slice(-5)
                  if (tapCountRef.current.length >= 5) {
                    router.push('/admin')
                    tapCountRef.current = []
                  }
                } else {
                  tapCountRef.current = [now]
                }
              }}
              className="flex items-center gap-2"
              title="Playbeat.Digital"
            >
              <img src="/playbeat-logo.png" alt="Playbeat" className="h-9 w-9 rounded-lg object-cover shadow-md" />
              <span className="hidden text-lg font-extrabold tracking-tight sm:block">
                <span className="pb-gradient-text">Playbeat</span>
                <span className="text-foreground">.Digital</span>
              </span>
            </button>
          </div>

          {/* Desktop search (compact) */}
          <form onSubmit={onSearch} className="relative hidden max-w-[200px] flex-1 md:block xl:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search products…"
              className="h-9 rounded-full border-border/60 bg-background/60 pl-9 pr-3 text-sm"
            />
          </form>

          {/* Desktop nav — scrollable to fit all categories */}
          <nav className="hidden flex-1 items-center gap-0.5 overflow-x-auto pb-scroll lg:flex xl:gap-1">
            {NAV_LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  'relative shrink-0 whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-medium transition-colors xl:px-3 xl:text-sm',
                  isActive(l.href)
                    ? 'text-foreground'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {l.label}
                {isActive(l.href) && (
                  <motion.span
                    layoutId="nav-active"
                    className="absolute inset-0 -z-10 rounded-full bg-primary/10 ring-1 ring-primary/20"
                    transition={{ type: 'spring', stiffness: 300, damping: 28 }}
                  />
                )}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-1.5">
            {/* Mobile search toggle */}
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Toggle search"
            >
              {searchOpen ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
            </Button>

            {/* Wishlist heart */}
            <Link
              href={user ? '/wishlist' : '/login'}
              className="relative flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-red-500"
              aria-label="Wishlist"
            >
              <Heart className="h-5 w-5" />
              {wishlistCount > 0 && (
                <Badge className="absolute -right-0.5 -top-0.5 h-4 min-w-[1rem] justify-center px-1 bg-red-500 text-[9px] font-bold text-white">
                  {wishlistCount}
                </Badge>
              )}
            </Link>

            {/* Cart */}
            <Link
              href={user ? '/cart' : '/login'}
              className="relative hidden h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-yellow-500 sm:flex"
              aria-label="Cart"
            >
              <ShoppingCart className="h-5 w-5" />
              {cartCount > 0 && (
                <Badge className="absolute -right-1 -top-1 h-5 min-w-[1.25rem] justify-center px-1 pb-gradient-brand text-[10px] font-bold text-white">
                  {cartCount}
                </Badge>
              )}
            </Link>

            {/* Auth: logged in → profile dropdown; logged out → signup/login buttons */}
            {!loading && user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center gap-1.5 rounded-full p-0.5 transition hover:bg-muted">
                    <Avatar className="h-8 w-8 ring-2 ring-primary/20">
                      {user.avatar && <AvatarImage src={user.avatar} alt={user.name} />}
                      <AvatarFallback className="pb-gradient-brand text-xs font-bold text-white">{initials}</AvatarFallback>
                    </Avatar>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>
                    <div className="flex flex-col">
                      <span className="text-sm font-semibold">{user.name}</span>
                      <span className="text-xs font-normal text-muted-foreground">{user.email}</span>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => router.push('/profile')}>
                    <UserCircle className="mr-2 h-4 w-4" /> My Profile
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push('/wishlist')}>
                    <Heart className="mr-2 h-4 w-4" /> My Wishlist
                    {wishlistCount > 0 && <Badge className="ml-auto bg-red-500 text-white">{wishlistCount}</Badge>}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="text-red-600 focus:text-red-600" onClick={onLogout}>
                    <LogOut className="mr-2 h-4 w-4" /> Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : !loading ? (
              <div className="hidden items-center gap-1.5 sm:flex">
                <Link href="/login">
                  <Button size="sm" className="gap-1.5 pb-btn-blue text-[10px]">
                    <LogIn className="h-4 w-4" /> Sign In
                  </Button>
                </Link>
                <Link href="/signup">
                  <Button size="sm" className="gap-1.5 pb-btn-green text-[10px]">
                    <UserPlus className="h-4 w-4" /> Sign Up
                  </Button>
                </Link>
              </div>
            ) : null}

            {/* Mobile menu */}
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>

        {/* Mobile search bar */}
        <AnimatePresence>
          {searchOpen && (
            <motion.form
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              onSubmit={onSearch}
              className="overflow-hidden border-t border-border/60 px-4 py-3 md:hidden"
            >
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search products…"
                  className="h-10 rounded-full pl-10 pr-4"
                  autoFocus
                />
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        {/* Mobile nav */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.nav
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="overflow-hidden border-t border-border/60 lg:hidden"
            >
              <div className="space-y-1 px-4 py-3">
                {NAV_LINKS.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      'block rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                      isActive(l.href)
                        ? 'bg-primary/10 text-foreground ring-1 ring-primary/20'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                    )}
                  >
                    {l.label}
                  </Link>
                ))}
                {/* App download — always visible in mobile menu */}
                <div className="my-2 border-t border-border/60" />
                <Link href="/appdownload" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-yellow-600 dark:text-yellow-400 hover:bg-yellow-500/10">
                  <Smartphone className="h-4 w-4" /> Download Our App
                </Link>

                {/* Auth section in mobile menu */}
                {user ? (
                  <>
                    <div className="flex items-center gap-2 px-3 py-2">
                      <Avatar className="h-8 w-8">
                        {user.avatar && <AvatarImage src={user.avatar} alt={user.name} />}
                        <AvatarFallback className="pb-gradient-brand text-xs font-bold text-white">{initials}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{user.name}</p>
                        <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                      </div>
                    </div>
                    <Link href="/profile" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground">
                      <UserCircle className="h-4 w-4" /> My Profile
                    </Link>
                    <Link href="/wishlist" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground">
                      <Heart className="h-4 w-4" /> My Wishlist {wishlistCount > 0 && <Badge className="ml-auto bg-red-500 text-white">{wishlistCount}</Badge>}
                    </Link>
                    <button onClick={() => { onLogout(); setMobileOpen(false) }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-500/10">
                      <LogOut className="h-4 w-4" /> Sign Out
                    </button>
                  </>
                ) : (
                  <>
                    <Link href="/login" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground">
                      <LogIn className="h-4 w-4" /> Sign In
                    </Link>
                    <Link href="/signup" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-primary hover:bg-primary/10">
                      <UserPlus className="h-4 w-4" /> Create Account
                    </Link>
                  </>
                )}
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </div>
    </header>
  )
}
