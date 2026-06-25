'use client'

import { Suspense } from 'react'
import { Gift } from 'lucide-react'
import { ProductListing } from '@/components/storefront/product-listing'

function GiftCardsListing() {
  return (
    <ProductListing
      type="Gift Cards"
      title="Gift Cards"
      subtitle="Steam, Google Play, Apple, PlayStation & more — digital codes delivered instantly"
      icon={Gift}
      gradient="bg-gradient-to-br from-orange-500 to-amber-500"
    />
  )
}

export default function GiftCardsPage() {
  return (
    <Suspense fallback={<div className="h-screen" />}>
      <GiftCardsListing />
    </Suspense>
  )
}
