import type { Metadata } from 'next'
import { AdminInfluencersClient } from '@/components/admin-influencers-client'

export const metadata: Metadata = {
  title: 'Influencers | Preptio Admin',
  robots: { index: false, follow: false },
}

export default function AdminInfluencersPage() {
  return <AdminInfluencersClient />
}
