'use client'

import { Suspense } from 'react'
import { Flame } from 'lucide-react'
import { ProductListing } from '@/components/storefront/product-listing'

function TrendingListing() {
  return (
    <ProductListing
      filter="trending"
      title="Trending Now"
      subtitle="Hot products everyone's buying this week — don't miss out on the hottest deals"
      icon={Flame}
      gradient="bg-gradient-to-br from-red-500 to-orange-500"
    />
  )
}

export default function TrendingPage() {
  return (
    <Suspense fallback={<div className="h-screen" />}>
      <TrendingListing />
    </Suspense>
  )
}
