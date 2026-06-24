'use client'

import { useState, useEffect } from 'react'
import { Download, X, Smartphone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { motion, AnimatePresence } from 'framer-motion'

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export function InstallAppButton() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [showBanner, setShowBanner] = useState(false)
  const [isInstalled, setIsInstalled] = useState(false)

  useEffect(() => {
    // Check if already installed (standalone mode)
    if (window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone === true) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsInstalled(true)
      return
    }

    // Listen for beforeinstallprompt event (Android Chrome)
    const handler = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
      // Show banner after 3 seconds if not dismissed before
      const dismissed = sessionStorage.getItem('pb-install-dismissed')
      if (!dismissed) {
        setTimeout(() => setShowBanner(true), 3000)
      }
    }
    window.addEventListener('beforeinstallprompt', handler)

    // Listen for appinstalled event
    const installedHandler = () => {
      setIsInstalled(true)
      setShowBanner(false)
      setDeferredPrompt(null)
    }
    window.addEventListener('appinstalled', installedHandler)

    return () => {
      window.removeEventListener('beforeinstallprompt', handler)
      window.removeEventListener('appinstalled', installedHandler)
    }
  }, [])

  const handleInstall = async () => {
    if (!deferredPrompt) return
    await deferredPrompt.prompt()
    const choice = await deferredPrompt.userChoice
    if (choice.outcome === 'accepted') {
      setIsInstalled(true)
    }
    setDeferredPrompt(null)
    setShowBanner(false)
  }

  const handleDismiss = () => {
    setShowBanner(false)
    sessionStorage.setItem('pb-install-dismissed', '1')
  }

  // Don't show if already installed or no deferred prompt
  if (isInstalled || (!deferredPrompt && !showBanner)) return null

  return (
    <>
      {/* Floating install banner */}
      <AnimatePresence>
        {showBanner && deferredPrompt && (
          <motion.div
            initial={{ opacity: 0, y: 80 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 80 }}
            transition={{ type: 'spring', damping: 22, stiffness: 250 }}
            className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-sm"
          >
            <div className="pb-glass flex items-center gap-3 rounded-2xl border border-yellow-500/30 p-4 shadow-2xl">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl pb-gradient-brand shadow-lg">
                <Smartphone className="h-6 w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold">Install Playbeat App</p>
                <p className="text-xs text-muted-foreground">Quick access · Full screen · Live updates</p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <Button size="sm" className="pb-gradient-brand h-8 gap-1" onClick={handleInstall}>
                  <Download className="h-3.5 w-3.5" /> Install
                </Button>
                <button onClick={handleDismiss} className="flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground hover:bg-muted">
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
