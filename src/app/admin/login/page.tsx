'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { Gamepad2, Mail, Lock, ArrowRight, Eye, EyeOff, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAdminAuth } from '@/lib/admin-auth'
import { toast } from 'sonner'

export default function AdminLoginPage() {
  const router = useRouter()
  const { setSession } = useAdminAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)

  // If already logged in, redirect to /admin
  useEffect(() => {
    fetch('/api/admin-auth/me').then((r) => r.json()).then((data) => {
      if (data.user) router.push('/admin')
    })
  }, [router])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !password) { toast.error('Email and password are required'); return }
    setLoading(true)
    try {
      const res = await fetch('/api/admin-auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error || 'Login failed'); return }
      setSession(data.user)
      toast.success(`Welcome back, ${data.user.name}!`)
      // Hard redirect to /admin — ensures cookie is sent and page fully reloads
      window.location.href = '/admin'
    } catch {
      toast.error('Login failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative min-h-screen w-full overflow-hidden">
      {/* Background image */}
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: 'url(/admin-bg.jpg)' }}
      />
      {/* Dark overlay for readability */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

      {/* Content */}
      <div className="relative z-10 flex min-h-screen items-center justify-center px-4 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="w-full max-w-md"
        >
          <div className="rounded-3xl border border-white/10 bg-white/10 p-8 shadow-2xl backdrop-blur-2xl">
            {/* Logo */}
            <div className="mb-8 text-center">
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 200, damping: 14, delay: 0.2 }}
                className="mx-auto mb-4"
              >
                <img src="/playbeat-logo.png" alt="Playbeat.Digital" className="mx-auto h-24 w-24 rounded-2xl object-cover shadow-xl" />
              </motion.div>
              <h1 className="text-2xl font-extrabold tracking-tight text-white">
                <span className="pb-gradient-text">Playbeat</span>.Digital
              </h1>
              <p className="mt-1 text-sm text-slate-300">Admin Panel — Sign in to manage your store</p>
            </div>

            <form onSubmit={submit} className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-slate-200">Email</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    type="email"
                    placeholder="admin@playbeat.digital"
                    className="border-white/10 bg-white/10 pl-10 text-white placeholder:text-slate-400"
                    autoComplete="email"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-slate-200">Password</Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    className="border-white/10 bg-white/10 pl-10 pr-10 text-white placeholder:text-slate-400"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <Button
                type="submit"
                className="w-full pb-gradient-brand text-white"
                disabled={loading}
              >
                {loading ? 'Signing in...' : 'Sign In to Admin Panel'} <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </form>

            <div className="mt-6 flex items-center justify-center gap-2 rounded-xl border border-white/5 bg-white/5 px-3 py-2.5 text-center">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              <p className="text-xs text-slate-300">Authorized personnel only · Role-based access control</p>
            </div>
          </div>

          {/* Back to store link */}
          <div className="mt-6 text-center">
            <a href="/" className="text-sm text-slate-300 transition hover:text-white">← Back to store</a>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
