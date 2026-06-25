'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { UserPlus, Mail, Lock, User, Phone, ArrowRight, Shield, Zap, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useCustomerAuth } from '@/lib/customer-auth'
import { toast } from 'sonner'

export default function SignupPage() {
  const router = useRouter()
  const { setSession } = useCustomerAuth()
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [phone, setPhone] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!firstName.trim()) { toast.error('First name is required'); return }
    if (!lastName.trim()) { toast.error('Last name is required'); return }
    if (!email || !/\S+@\S+\.\S+/.test(email)) { toast.error('Enter a valid email'); return }
    if (password.length < 6) { toast.error('Password must be at least 6 characters'); return }
    if (!phone.trim() || phone.trim().length < 7) { toast.error('A valid mobile number is required'); return }
    setLoading(true)
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
          password,
          phone: phone.trim(),
        }),
      })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error || 'Signup failed'); return }
      setSession(data.user)
      toast.success(`Welcome to Playbeat.Digital, ${firstName}!`)
      router.push('/')
    } catch {
      toast.error('Signup failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative min-h-[calc(100vh-4rem)] overflow-hidden">
      {/* === Background image (lower mid section) === */}
      <div className="absolute inset-0">
        <img
          src="/hero-gamer-setup.jpg"
          alt=""
          className="h-full w-full object-cover"
        />
        {/* Cinematic gradient overlay: dark top for form legibility, fades to clear */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/85 via-black/70 to-black/50" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-transparent to-black/40" />
        {/* Brand tint strip at top */}
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-red-500 via-orange-500 to-yellow-500" />
      </div>

      {/* === Content === */}
      <div className="relative flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-lg"
        >
          <div className="rounded-3xl border border-white/15 bg-black/50 p-8 shadow-2xl backdrop-blur-xl">
            {/* Header */}
            <div className="mb-6 text-center">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl pb-gradient-brand text-white shadow-lg">
                <UserPlus className="h-7 w-7" />
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight text-white drop-shadow">Create your account</h1>
              <p className="mt-1 text-sm text-white/80">Sign up to buy products, save your wishlist & track orders</p>
            </div>

            <form onSubmit={submit} className="space-y-4">
              {/* First Name + Last Name */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-white/90">First Name</Label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/50" />
                    <Input
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="Ahmed"
                      className="border-white/20 bg-white/10 pl-10 text-white placeholder:text-white/40 focus:border-yellow-400"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-white/90">Last Name</Label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/50" />
                    <Input
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Khan"
                      className="border-white/20 bg-white/10 pl-10 text-white placeholder:text-white/40 focus:border-yellow-400"
                    />
                  </div>
                </div>
              </div>

              {/* Mobile Number (required) */}
              <div className="space-y-1.5">
                <Label className="text-white/90">Mobile Number <span className="text-yellow-400">*</span></Label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/50" />
                  <Input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="03xx xxx xxxx"
                    className="border-white/20 bg-white/10 pl-10 text-white placeholder:text-white/40 focus:border-yellow-400"
                  />
                </div>
              </div>

              {/* Email */}
              <div className="space-y-1.5">
                <Label className="text-white/90">Email</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/50" />
                  <Input
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    type="email"
                    placeholder="you@example.com"
                    className="border-white/20 bg-white/10 pl-10 text-white placeholder:text-white/40 focus:border-yellow-400"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <Label className="text-white/90">Password</Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/50" />
                  <Input
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    type="password"
                    placeholder="Min 6 characters"
                    className="border-white/20 bg-white/10 pl-10 text-white placeholder:text-white/40 focus:border-yellow-400"
                  />
                </div>
              </div>

              <Button type="submit" className="w-full pb-gradient-brand shadow-lg" disabled={loading}>
                {loading ? 'Creating account...' : 'Create Account'} <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </form>

            {/* Trust badges */}
            <div className="mt-5 flex items-center justify-center gap-4 text-[11px] text-white/70">
              <span className="flex items-center gap-1"><Shield className="h-3 w-3 text-emerald-400" /> Secure</span>
              <span className="flex items-center gap-1"><Zap className="h-3 w-3 text-yellow-400" /> Instant delivery</span>
              <span className="flex items-center gap-1"><CheckCircle2 className="h-3 w-3 text-emerald-400" /> 12k+ customers</span>
            </div>

            <p className="mt-5 text-center text-sm text-white/80">
              Already have an account?{' '}
              <Link href="/login" className="font-semibold text-yellow-400 hover:underline">Sign in</Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
