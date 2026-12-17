import type { Metadata } from 'next'
import { StandalonePaywall } from '@/components/paywall-gate'

export const metadata: Metadata = {
  title: 'Full Access Required | Preptio',
  robots: { index: false, follow: false },
}

export default function PaywallPage() {
  return <StandalonePaywall />
}
