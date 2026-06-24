'use client'

import { Suspense } from 'react'
import { Gamepad2 } from 'lucide-react'
import { ProductListing } from '@/components/storefront/product-listing'

function GamesListing() {
  return (
    <ProductListing
      type="Games"
      title="Games"
      subtitle="Top game keys & accounts — delivered instantly to your inbox"
      icon={Gamepad2}
      gradient="pb-gradient-brand"
    />
  )
}

export default function GamesPage() {
  return (
    <Suspense fallback={<div className="h-screen" />}>
      <GamesListing />
    </Suspense>
  )
}
