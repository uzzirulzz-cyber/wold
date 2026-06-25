'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  Gamepad2, Download, Smartphone, Check, Zap, Shield, Bell, ShoppingCart,
  Heart, ArrowRight, Chrome, Apple, Star,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export default function AppDownloadPage() {
  const router = useRouter()
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [isInstalled, setIsInstalled] = useState(false)
  const [isIOS, setIsIOS] = useState(false)
  const [isAndroid, setIsAndroid] = useState(false)

  useEffect(() => {
    // Detect platform
    const ua = navigator.userAgent
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsIOS(/iPad|iPhone|iPod/.test(ua) && !(window as any).MSStream)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsAndroid(/Android/.test(ua))

    // Check if already installed
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstalled(true)
    }

    // Listen for install prompt
    const handler = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  const handleInstall = async () => {
    if (!deferredPrompt) {
      toast.info('Use Chrome menu → "Install app"', { description: 'Or tap the ⋮ menu in your browser' })
      return
    }
    await deferredPrompt.prompt()
    const choice = await deferredPrompt.userChoice
    if (choice.outcome === 'accepted') {
      setIsInstalled(true)
      toast.success('Playbeat app installed!', { description: 'Find it on your home screen' })
    }
    setDeferredPrompt(null)
  }

  const features = [
    { icon: Zap, title: 'Instant Delivery', desc: 'Get game keys & licenses immediately after purchase', color: 'from-yellow-500 to-amber-500' },
    { icon: ShoppingCart, title: 'Buy in 1 Tap', desc: '4 pricing tiers: 1 month, 3 months, 6 months, 1 year', color: 'from-emerald-500 to-teal-500' },
    { icon: Heart, title: 'Wishlist', desc: 'Save products you love and buy them later', color: 'from-red-500 to-rose-500' },
    { icon: Bell, title: 'Live Updates', desc: 'New products & deals appear automatically — no update needed', color: 'from-blue-500 to-cyan-500' },
    { icon: Shield, title: 'Secure Payments', desc: 'JazzCash, Easypaisa, Stripe & PayPal — all protected', color: 'from-violet-500 to-purple-500' },
    { icon: Gamepad2, title: 'Full Catalog', desc: 'Games, AI Tools, Gift Cards, Software, Subscriptions & more', color: 'from-orange-500 to-red-500' },
  ]

  const steps = isIOS
    ? [
        { num: 1, title: 'Tap the Share button', desc: 'In Safari, tap the Share icon (box with arrow) at the bottom' },
        { num: 2, title: 'Select "Add to Home Screen"', desc: 'Scroll down and tap "Add to Home Screen"' },
        { num: 3, title: 'Tap "Add"', desc: 'Confirm — the Playbeat app appears on your home screen' },
      ]
    : [
        { num: 1, title: 'Tap "Install App" below', desc: 'Or use Chrome menu (⋮) → "Install app"' },
        { num: 2, title: 'Confirm installation', desc: 'Chrome will ask to install — tap "Install"' },
        { num: 3, title: 'Open from home screen', desc: 'Find the Playbeat icon on your home screen and tap to open' },
      ]

  return (
    <div className="pb-app-bg min-h-[calc(100vh-4rem)]">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="text-center"
        >
          <Link href="/" className="mb-6 inline-flex items-center gap-2">
            <img src="/playbeat-logo.png" alt="Playbeat" className="h-12 w-12 rounded-xl object-cover shadow-lg" />
            <span className="text-xl font-extrabold tracking-tight">
              <span className="pb-gradient-text">Playbeat</span><span className="text-foreground">.Digital</span>
            </span>
          </Link>

          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
            Get the <span className="pb-gradient-text">Playbeat App</span>
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm text-muted-foreground sm:text-base">
            Install Playbeat.Digital on your phone for instant access to game keys, AI tools,
            gift cards & more — full screen, live updates, no app store needed.
          </p>

          {/* App icon */}
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
            className="mx-auto mt-8"
          >
            <img src="/playbeat-logo.png" alt="Playbeat App" className="mx-auto h-28 w-28 rounded-3xl object-cover shadow-2xl" />
          </motion.div>
        </motion.div>

        {/* Install button or installed state */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mx-auto mt-8 max-w-md"
        >
          {isInstalled ? (
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center">
              <Check className="mx-auto mb-2 h-10 w-10 text-emerald-500" />
              <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">App Installed!</p>
              <p className="mt-1 text-sm text-muted-foreground">Find the Playbeat icon on your home screen.</p>
              <Button className="mt-4 pb-gradient-brand" onClick={() => router.push('/')}>
                Open Store <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {!isIOS && (
                <Button
                  size="lg"
                  className="w-full pb-gradient-brand text-base"
                  onClick={handleInstall}
                >
                  <Download className="mr-2 h-5 w-5" /> Install Playbeat App
                </Button>
              )}
              {isIOS && (
                <div className="rounded-xl border border-border bg-muted/20 p-4 text-center">
                  <Apple className="mx-auto mb-2 h-8 w-8 text-muted-foreground" />
                  <p className="text-sm font-medium">Install via Safari</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Tap the Share button → "Add to Home Screen"
                  </p>
                </div>
              )}
              <p className="text-center text-xs text-muted-foreground">
                {isAndroid ? (
                  <span className="flex items-center justify-center gap-1"><Chrome className="h-3.5 w-3.5" /> Works best in Chrome</span>
                ) : isIOS ? (
                  <span className="flex items-center justify-center gap-1"><Apple className="h-3.5 w-3.5" /> Works best in Safari</span>
                ) : (
                  'Free · No app store · Instant updates'
                )}
              </p>
            </div>
          )}
        </motion.div>

        {/* Features grid */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 + i * 0.08 }}
              className="pb-glass rounded-2xl p-5 pb-lift"
            >
              <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${f.color} text-white shadow-md`}>
                <f.icon className="h-5 w-5" />
              </div>
              <p className="text-sm font-semibold">{f.title}</p>
              <p className="mt-1 text-xs text-muted-foreground">{f.desc}</p>
            </motion.div>
          ))}
        </motion.div>

        {/* Installation steps */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="mt-12"
        >
          <h2 className="mb-6 text-center text-xl font-bold">How to Install</h2>
          <div className="mx-auto max-w-2xl space-y-4">
            {steps.map((step) => (
              <div key={step.num} className="pb-glass flex items-start gap-4 rounded-2xl p-5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl pb-gradient-brand text-base font-bold text-navy">
                  {step.num}
                </div>
                <div>
                  <p className="text-sm font-semibold">{step.title}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Rating */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="mt-12 text-center"
        >
          <div className="mb-2 flex items-center justify-center gap-1">
            {[1, 2, 3, 4, 5].map((s) => <Star key={s} className="h-5 w-5 fill-yellow-500 text-yellow-500" />)}
          </div>
          <p className="text-sm text-muted-foreground">Rated 5/5 by 2,400+ customers</p>
        </motion.div>

        {/* CTA */}
        {!isInstalled && (
          <div className="mt-10 text-center">
            <Button size="lg" className="pb-gradient-brand" onClick={() => router.push('/')}>
              <Smartphone className="mr-2 h-5 w-5" /> Browse Products Instead
            </Button>
          </div>
        )}

        {/* Footer note */}
        <p className="mt-12 text-center text-xs text-muted-foreground">
          The Playbeat app is a Progressive Web App (PWA) — it installs directly from your browser,
          no Google Play or App Store needed. Updates are automatic and instant.
        </p>
      </div>
    </div>
  )
}
