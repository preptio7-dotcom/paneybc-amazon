import { Suspense } from 'react'
import BuySubscriptionContent from './buy-subscription-client'
import { getPublicPricing } from '@/lib/public-pricing'

export const dynamic = 'force-dynamic'

export default async function BuySubscriptionPage() {
  const { onetimePkr } = await getPublicPricing()

  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-background-light flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-text-light">Loading subscription form...</p>
          </div>
        </main>
      }
    >
      <BuySubscriptionContent initialOnetimePkr={onetimePkr} />
    </Suspense>
  )
}
