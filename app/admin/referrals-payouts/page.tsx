import type { Metadata } from 'next'
import { AdminReferralsPayoutsClient } from '@/components/admin-referrals-payouts-client'

export const metadata: Metadata = {
  title: 'Referrals & Payouts | Preptio Admin',
  robots: { index: false, follow: false },
}

export default function AdminReferralsPayoutsPage() {
  return <AdminReferralsPayoutsClient />
}
