'use client'

import { Suspense } from 'react'
import { Trophy } from 'lucide-react'
import { ProductListing } from '@/components/storefront/product-listing'

function BestValueListing() {
  return (
    <ProductListing
      filter="featured"
      title="Best Value"
      subtitle="Hand-picked deals & top-value products — maximum savings on premium digital goods"
      icon={Trophy}
      gradient="bg-gradient-to-br from-emerald-500 to-teal-500"
    />
  )
}

export default function BestValuePage() {
  return (
    <Suspense fallback={<div className="h-screen" />}>
      <BestValueListing />
    </Suspense>
  )
}
