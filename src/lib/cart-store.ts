'use client'

import { create } from 'zustand'

type CartItem = {
  id: string
  productId: string
  productName: string
  productType: string
  duration: string
  price: number
  quantity: number
  image: string | null
}

type CartState = {
  items: CartItem[]
  count: number
  total: number
  loading: boolean
  fetchCart: () => Promise<void>
  addItem: (item: { productId: string; productName: string; productType: string; duration: string; price: number; image?: string }) => Promise<boolean>
  updateQuantity: (id: string, quantity: number) => Promise<void>
  removeItem: (id: string) => Promise<void>
  clear: () => void
}

export const useCart = create<CartState>((set, get) => ({
  items: [],
  count: 0,
  total: 0,
  loading: false,
  fetchCart: async () => {
    try {
      const res = await fetch('/api/cart')
      const data = await res.json()
      set({ items: data.items || [], count: data.count || 0, total: data.total || 0 })
    } catch {
      set({ items: [], count: 0, total: 0 })
    }
  },
  addItem: async (item) => {
    try {
      const res = await fetch('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item),
      })
      const data = await res.json()
      if (!res.ok) return false
      await get().fetchCart()
      return true
    } catch {
      return false
    }
  },
  updateQuantity: async (id, quantity) => {
    try {
      await fetch(`/api/cart/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ quantity }) })
      await get().fetchCart()
    } catch {}
  },
  removeItem: async (id) => {
    try {
      await fetch(`/api/cart/${id}`, { method: 'DELETE' })
      await get().fetchCart()
    } catch {}
  },
  clear: () => set({ items: [], count: 0, total: 0 }),
}))
