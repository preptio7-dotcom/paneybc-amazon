import type { Metadata } from 'next'
import PricingPageClient from '@/components/pricing-page-client'
import { getPublicPricing } from '@/lib/public-pricing'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Preptio Pricing — One-Time Lifetime Access for PKR 500',
  description:
    'Get lifetime access to all Preptio CA practice tests and mocks with a single one-time payment of PKR 500. No monthly or yearly plans.',
}

export default async function PricingPage() {
  const { onetimePkr, paywallEnabled } = await getPublicPricing()

  return (
    <PricingPageClient
      initialOnetimePkr={onetimePkr}
      initialPaywallEnabled={paywallEnabled}
    />
  )
}
