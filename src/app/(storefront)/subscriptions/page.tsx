'use client'

import { Suspense } from 'react'
import { Film } from 'lucide-react'
import { ProductListing } from '@/components/storefront/product-listing'

function SubscriptionsListing() {
  return (
    <ProductListing
      type="Subscriptions"
      title="Subscriptions"
      subtitle="Netflix, Spotify, YouTube Premium & more — premium streaming at the best price"
      icon={Film}
      gradient="bg-gradient-to-br from-red-500 to-rose-500"
    />
  )
}

export default function SubscriptionsPage() {
  return (
    <Suspense fallback={<div className="h-screen" />}>
      <SubscriptionsListing />
    </Suspense>
  )
}
