import type { Metadata } from 'next'
import { StorefrontHeader } from '@/components/storefront/header'
import { StorefrontFooter } from '@/components/storefront/footer'
import { InstallAppButton } from '@/components/storefront/install-app'
import { FloatingAppButton } from '@/components/storefront/floating-app-button'

export const metadata: Metadata = {
  title: 'Playbeat.Digital — Premium Digital Marketplace',
  description:
    'Pakistan\'s premier digital marketplace for game keys, AI tools, software licenses, and gift cards. Instant delivery, trusted by thousands.',
  keywords: ['Playbeat', 'Digital', 'Game Keys', 'AI Tools', 'Gift Cards', 'Software', 'Pakistan'],
}

export default function StorefrontLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="pb-app-bg flex min-h-screen flex-col bg-background text-foreground">
      <StorefrontHeader />
      <main className="flex-1">{children}</main>
      <StorefrontFooter />
      <InstallAppButton />
      <FloatingAppButton />
    </div>
  )
}
