'use client'

import { Suspense } from 'react'
import { ShieldCheck } from 'lucide-react'
import { ProductListing } from '@/components/storefront/product-listing'

function SoftwareListing() {
  return (
    <ProductListing
      type="Software"
      title="Software"
      subtitle="Antivirus, Office, VPN, Windows & more — genuine license keys at unbeatable prices"
      icon={ShieldCheck}
      gradient="bg-gradient-to-br from-blue-500 to-cyan-500"
    />
  )
}

export default function SoftwarePage() {
  return (
    <Suspense fallback={<div className="h-screen" />}>
      <SoftwareListing />
    </Suspense>
  )
}
