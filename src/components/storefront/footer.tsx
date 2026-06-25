'use client'

import Link from 'next/link'
import { Gamepad2, Mail, MapPin, Zap, MessageCircle, Facebook, Instagram, Youtube, Music2, Smartphone } from 'lucide-react'
import { motion } from 'framer-motion'

const PAYMENT_METHODS = ['JazzCash', 'Easypaisa', 'Stripe', 'PayPal']

// Payment logos — real PNG files from uploaded brand assets
const PAYMENT_LOGOS = [
  { name: 'Visa', src: '/payment-logos/visa.png' },
  { name: 'Mastercard', src: '/payment-logos/mastercard.png' },
  { name: 'JazzCash', src: '/payment-logos/jazzcash.png' },
  { name: 'Easypaisa', src: '/payment-logos/easypaisa.png' },
  { name: 'Stripe', src: '/payment-logos/stripe.png' },
  { name: 'PayPal', src: '/payment-logos/paypal.png' },
  { name: 'Tether USDT', src: '/payment-logos/tether.png' },
  { name: 'Bank Alfalah', src: '/payment-logos/bank-alfalah.png' },
  { name: 'Meezan Bank', src: '/payment-logos/meezan-bank.png' },
  { name: 'UBL', src: '/payment-logos/ubl.png' },
]

const SOCIAL_LINKS = [
  { icon: Facebook, href: 'https://facebook.com/playbeatdigital', label: 'Facebook', bg: 'bg-[#1877F2]', ring: 'ring-[#1877F2]/30' },
  { icon: Instagram, href: 'https://instagram.com/playbeatdigital', label: 'Instagram', bg: 'bg-gradient-to-br from-[#833AB4] via-[#FD1D1D] to-[#FCB045]', ring: 'ring-[#E1306C]/30' },
  { icon: Youtube, href: 'https://youtube.com/@playbeatdigital', label: 'YouTube', bg: 'bg-[#FF0000]', ring: 'ring-[#FF0000]/30' },
  { icon: Music2, href: 'https://tiktok.com/@playbeatdigital', label: 'TikTok', bg: 'bg-gradient-to-br from-[#25F4EE] via-[#000000] to-[#FE2C55]', ring: 'ring-[#FE2C55]/30' },
  { icon: MessageCircle, href: 'https://wa.me/923321579333', label: 'WhatsApp', bg: 'bg-[#25D366]', ring: 'ring-[#25D366]/30' },
]

const QUICK_LINKS = [
  { label: 'Home', href: '/' },
  { label: 'Games', href: '/games' },
  { label: 'Gift Cards', href: '/giftcards' },
  { label: 'Software', href: '/software' },
  { label: 'AI Tools', href: '/aitools' },
  { label: 'Subscriptions', href: '/subscriptions' },
  { label: 'Best Value', href: '/bestvalue' },
  { label: 'Trending', href: '/trending' },
]

const CATEGORY_LINKS = [
  { label: 'Games', href: '/games' },
  { label: 'Gift Cards', href: '/giftcards' },
  { label: 'Software', href: '/software' },
  { label: 'AI Tools', href: '/aitools' },
  { label: 'Subscriptions', href: '/subscriptions' },
  { label: 'Top-Up', href: '/games' },
]

export function StorefrontFooter() {
  return (
    <footer className="mt-auto pb-footer">
      <div>
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {/* About + Social */}
            <div>
              <Link href="/" className="flex items-center gap-2">
                <img src="/playbeat-logo.png" alt="Playbeat" className="h-9 w-9 rounded-lg object-cover shadow-md" />
                <span className="text-lg font-extrabold tracking-tight">
                  <span className="pb-gradient-text">Playbeat</span>
                  <span className="text-white">.Digital</span>
                </span>
              </Link>
              <p className="mt-3 text-sm leading-relaxed text-slate-400">
                Pakistan&apos;s premier digital marketplace for game keys, software licenses, AI
                tools, and gift cards. Instant delivery. Trusted by thousands.
              </p>
              {/* Social Links — circular brand-colored icons */}
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                {SOCIAL_LINKS.map((s) => (
                  <motion.a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    whileHover={{ y: -3, scale: 1.1 }}
                    whileTap={{ scale: 0.95 }}
                    className={`flex h-10 w-10 items-center justify-center rounded-full text-white shadow-lg ring-2 transition-all ${s.bg} ${s.ring} hover:shadow-xl`}
                    aria-label={s.label}
                    title={s.label}
                  >
                    <s.icon className="h-5 w-5" fill="currentColor" />
                  </motion.a>
                ))}
              </div>
            </div>

            {/* Quick Links */}
            <div>
              <h3 className="text-sm font-semibold text-white">Quick Links</h3>
              <ul className="mt-4 grid grid-cols-2 gap-x-2 gap-y-2 text-sm">
                {QUICK_LINKS.map((l) => (
                  <li key={l.label}>
                    <Link
                      href={l.href}
                      className="text-slate-400 transition-colors hover:text-red-400"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Categories */}
            <div>
              <h3 className="text-sm font-semibold text-white">Categories</h3>
              <ul className="mt-4 space-y-2 text-sm">
                {CATEGORY_LINKS.map((c) => (
                  <li key={c.label}>
                    <Link
                      href={c.href}
                      className="text-slate-400 transition-colors hover:text-red-400"
                    >
                      {c.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Contact */}
            <div>
              <h3 className="text-sm font-semibold text-white">Contact Us</h3>
              <ul className="mt-4 space-y-3 text-sm text-slate-400">
                <li>
                  <a
                    href="https://wa.me/923321579333"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-start gap-2 transition-colors hover:text-emerald-500"
                  >
                    <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                    <span>WhatsApp: 0332 157 9333</span>
                  </a>
                </li>
                <li>
                  <a
                    href="mailto:info@playbeat.digital"
                    className="flex items-start gap-2 transition-colors hover:text-primary"
                  >
                    <Mail className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span>info@playbeat.digital</span>
                  </a>
                </li>
                <li className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>Pakistan</span>
                </li>
              </ul>
              <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 ring-1 ring-inset ring-emerald-500/20">
                <Zap className="h-3 w-3" />
                24/7 Instant Delivery
              </div>

              {/* Download Our App — prominent button in Contact section */}
              <div className="mt-5 rounded-xl border border-yellow-500/30 bg-yellow-500/10 p-4">
                <p className="flex items-center gap-1.5 text-sm font-bold text-yellow-400">
                  <Smartphone className="h-4 w-4" /> Download Our App
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Install on your phone for instant access & live updates.
                </p>
                <a
                  href="/appdownload"
                  className="mt-3 flex items-center justify-center gap-2 rounded-lg pb-gradient-brand px-4 py-2.5 text-sm font-bold text-navy transition hover:opacity-90"
                >
                  <Smartphone className="h-4 w-4" /> Download Now
                </a>
              </div>
            </div>
          </div>

          {/* Payment methods */}
          {/* Payment methods — real branded PNG logos */}
          <div className="mt-10 border-t border-white/5 pt-6">
            <p className="mb-4 text-center text-xs font-semibold uppercase tracking-wider text-slate-500">We Accept</p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              {PAYMENT_LOGOS.map((p) => (
                <div
                  key={p.name}
                  className="group flex h-10 items-center justify-center rounded-lg border border-white/10 bg-white px-3 shadow-sm transition-all hover:scale-105 hover:border-yellow-500/40 hover:shadow-md"
                  title={p.name}
                >
                  <img src={p.src} alt={p.name} className="h-6 object-contain" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Copyright bar */}
      <div className="border-t border-white/5 bg-black/30">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-slate-400 sm:flex-row sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} Playbeat.Digital. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link href="#" className="hover:text-white">Privacy</Link>
            <Link href="#" className="hover:text-white">Terms</Link>
            <Link href="#" className="hover:text-white">Refund Policy</Link>
            <Link href="/admin" className="text-slate-600 hover:text-yellow-400">Admin</Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
