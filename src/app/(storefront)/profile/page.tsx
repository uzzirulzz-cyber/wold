'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { User, Mail, Phone, Globe, Wallet, Award, ShoppingBag, Heart, LogOut, Clock } from 'lucide-react'
import { useCustomerAuth } from '@/lib/customer-auth'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { formatPKR } from '@/lib/currency'
import { toast } from 'sonner'

export default function ProfilePage() {
  const router = useRouter()
  const { user, loading, fetchMe, clearSession } = useCustomerAuth()

  useEffect(() => {
    fetchMe()
  }, [fetchMe])

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!loading && !user) {
      router.push('/login')
    }
  }, [loading, user, router])

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    clearSession()
    toast.success('Signed out successfully')
    router.push('/')
  }

  if (loading || !user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
      </div>
    )
  }

  const initials = user.name.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase()

  return (
    <div className="pb-app-bg min-h-[calc(100vh-4rem)]">
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          {/* Profile header card */}
          <div className="pb-glass rounded-3xl p-6 shadow-lg sm:p-8">
            <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
              <Avatar className="h-20 w-20 ring-4 ring-primary/20">
                {user.avatar && <AvatarImage src={user.avatar} alt={user.name} />}
                <AvatarFallback className="pb-gradient-brand text-xl font-bold text-white">{initials}</AvatarFallback>
              </Avatar>
              <div className="flex-1 text-center sm:text-left">
                <h1 className="text-2xl font-extrabold tracking-tight">{user.name}</h1>
                <p className="text-sm text-muted-foreground">{user.email}</p>
                <div className="mt-2 flex flex-wrap justify-center gap-2 sm:justify-start">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Active
                  </span>
                  {user.createdAt && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                      <Clock className="h-3 w-3" /> Joined {new Date(user.createdAt).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={logout}>
                <LogOut className="mr-2 h-4 w-4" /> Sign Out
              </Button>
            </div>
          </div>

          {/* Stats grid */}
          <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              { label: 'Total Orders', value: user.totalOrders ?? 0, icon: ShoppingBag, color: 'from-blue-500 to-cyan-500' },
              { label: 'Total Spent', value: formatPKR(user.totalSpent ?? 0), icon: Wallet, color: 'from-emerald-500 to-teal-500' },
              { label: 'Wallet', value: formatPKR(user.walletBalance ?? 0), icon: Wallet, color: 'from-orange-500 to-amber-500' },
              { label: 'Reward Points', value: user.rewardPoints ?? 0, icon: Award, color: 'from-violet-500 to-purple-500' },
            ].map((s) => (
              <div key={s.label} className="pb-glass flex items-center gap-3 rounded-2xl p-4 pb-lift">
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${s.color} text-white`}>
                  <s.icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-lg font-bold pb-count">{s.value}</p>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Account details */}
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="pb-glass rounded-2xl p-6">
              <h2 className="mb-4 text-sm font-semibold">Account Details</h2>
              <div className="space-y-3 text-sm">
                <div className="flex items-center gap-3">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Name:</span>
                  <span className="font-medium">{user.name}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Email:</span>
                  <span className="font-medium">{user.email}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Phone:</span>
                  <span className="font-medium">{user.phone || '—'}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Globe className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Country:</span>
                  <span className="font-medium">{user.country || '—'}</span>
                </div>
              </div>
            </div>

            <div className="pb-glass rounded-2xl p-6">
              <h2 className="mb-4 text-sm font-semibold">Quick Actions</h2>
              <div className="space-y-2">
                <Link href="/wishlist" className="flex items-center gap-3 rounded-xl border border-border p-3 transition hover:bg-accent/40">
                  <Heart className="h-4 w-4 text-red-500" />
                  <span className="text-sm font-medium">My Wishlist</span>
                </Link>
                <Link href="/games" className="flex items-center gap-3 rounded-xl border border-border p-3 transition hover:bg-accent/40">
                  <ShoppingBag className="h-4 w-4 text-blue-500" />
                  <span className="text-sm font-medium">Continue Shopping</span>
                </Link>
                <Link href="/" className="flex items-center gap-3 rounded-xl border border-border p-3 transition hover:bg-accent/40">
                  <Wallet className="h-4 w-4 text-emerald-500" />
                  <span className="text-sm font-medium">Browse Deals</span>
                </Link>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
