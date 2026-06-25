'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { usePathname } from 'next/navigation'
import { Smartphone, X } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

export function FloatingAppButton() {
  const router = useRouter()
  const pathname = usePathname()
  const [visible, setVisible] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  // Don't show on /appdownload or /admin pages
  useEffect(() => {
    if (pathname === '/appdownload' || pathname.startsWith('/admin') || pathname.startsWith('/login') || pathname.startsWith('/signup')) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setVisible(false)
      return
    }

    // Check if already dismissed this session
    const d = sessionStorage.getItem('pb-float-app-dismissed')
    if (d) { setDismissed(true); return }

    // Show after 5 seconds
    const timer = setTimeout(() => setVisible(true), 5000)
    return () => clearTimeout(timer)
  }, [pathname])

  // Check if PWA is installed
  useEffect(() => {
    if (window.matchMedia('(display-mode: standalone)').matches) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setVisible(false)
    }
  }, [])

  const dismiss = () => {
    setVisible(false)
    setDismissed(true)
    sessionStorage.setItem('pb-float-app-dismissed', '1')
  }

  if (!visible || dismissed) return null

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, scale: 0.8, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.8, y: 20 }}
        transition={{ type: 'spring', damping: 20, stiffness: 300 }}
        className="fixed bottom-4 right-4 z-40 lg:hidden"
      >
        <div className="flex items-center gap-2 rounded-full border border-yellow-500/40 bg-yellow-500/15 py-2 pl-4 pr-2 backdrop-blur-xl shadow-2xl">
          <button
            onClick={() => router.push('/appdownload')}
            className="flex items-center gap-2 text-xs font-bold text-yellow-400"
          >
            <Smartphone className="h-4 w-4" />
            <span>Get the App</span>
          </button>
          <button
            onClick={dismiss}
            className="flex h-5 w-5 items-center justify-center rounded-full text-yellow-400/60 hover:text-yellow-400"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  )
}
