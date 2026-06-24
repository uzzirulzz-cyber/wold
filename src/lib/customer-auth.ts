'use client'

import { create } from 'zustand'

export type CustomerUser = {
  id: string
  name: string
  email: string
  avatar: string | null
  phone?: string | null
  country?: string | null
  walletBalance?: number
  rewardPoints?: number
  totalOrders?: number
  totalSpent?: number
  createdAt?: string
}

type AuthState = {
  user: CustomerUser | null
  wishlist: string[]
  loading: boolean
  fetchMe: () => Promise<void>
  setSession: (user: CustomerUser) => void
  clearSession: () => void
  toggleWishlist: (productId: string) => void
  setWishlist: (ids: string[]) => void
}

export const useCustomerAuth = create<AuthState>((set, get) => ({
  user: null,
  wishlist: [],
  loading: true,
  fetchMe: async () => {
    try {
      const res = await fetch('/api/auth/me')
      const data = await res.json()
      if (data.user) {
        set({ user: data.user, wishlist: data.wishlist || [], loading: false })
      } else {
        set({ user: null, wishlist: [], loading: false })
      }
    } catch {
      set({ user: null, wishlist: [], loading: false })
    }
  },
  setSession: (user) => set({ user, loading: false }),
  clearSession: () => set({ user: null, wishlist: [] }),
  toggleWishlist: (productId) => {
    const cur = get().wishlist
    if (cur.includes(productId)) {
      set({ wishlist: cur.filter((id) => id !== productId) })
    } else {
      set({ wishlist: [...cur, productId] })
    }
  },
  setWishlist: (ids) => set({ wishlist: ids }),
}))
