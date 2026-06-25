'use client'

import { Suspense } from 'react'
import { Brain } from 'lucide-react'
import { ProductListing } from '@/components/storefront/product-listing'

function AiToolsListing() {
  return (
    <ProductListing
      type="AI Tools"
      title="AI Tools"
      subtitle="ChatGPT, Midjourney, Claude & more — instant activation"
      icon={Brain}
      gradient="pb-gradient-blue"
    />
  )
}

export default function AiToolsPage() {
  return (
    <Suspense fallback={<div className="h-screen" />}>
      <AiToolsListing />
    </Suspense>
  )
}
