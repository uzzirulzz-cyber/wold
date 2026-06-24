'use client'

import { create } from 'zustand'

export type AdminUser = {
  id: string
  name: string
  email: string
  role: string
  avatar: string | null
  status?: string
  twoFA?: boolean
  lastLogin?: string | null
  createdAt?: string
}

type AdminAuthState = {
  user: AdminUser | null
  loading: boolean
  fetchMe: () => Promise<boolean>
  setSession: (user: AdminUser) => void
  clearSession: () => void
}

const STORAGE_KEY = 'pb-admin-user'

export const useAdminAuth = create<AdminAuthState>((set, get) => ({
  user: null,
  loading: true,
  fetchMe: async () => {
    try {
      const res = await fetch('/api/admin-auth/me')
      const data = await res.json()
      if (data.user) {
        set({ user: data.user, loading: false })
        // Cache in localStorage as fallback
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data.user)) } catch {}
        return true
      }
      // Fallback: check localStorage (cookie might not be sent on sameSite issues)
      try {
        const cached = localStorage.getItem(STORAGE_KEY)
        if (cached) {
          const user = JSON.parse(cached)
          set({ user, loading: false })
          return true
        }
      } catch {}
      set({ user: null, loading: false })
      return false
    } catch {
      // Fallback: check localStorage on network error
      try {
        const cached = localStorage.getItem(STORAGE_KEY)
        if (cached) {
          const user = JSON.parse(cached)
          set({ user, loading: false })
          return true
        }
      } catch {}
      set({ user: null, loading: false })
      return false
    }
  },
  setSession: (user) => {
    set({ user, loading: false })
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(user)) } catch {}
  },
  clearSession: () => {
    set({ user: null })
    try { localStorage.removeItem(STORAGE_KEY) } catch {}
  },
}))
