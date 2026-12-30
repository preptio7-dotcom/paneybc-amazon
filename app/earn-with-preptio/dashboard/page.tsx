import type { Metadata } from 'next'
import { Navigation } from '@/components/navigation'
import { Footer } from '@/components/footer'
import { PartnerDashboardClient } from '@/components/partner-dashboard-client'

export const metadata: Metadata = {
  title: 'Partner Dashboard | Earn with Preptio',
  robots: { index: false, follow: false },
}

export default function PartnerDashboardPage() {
  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-100">
      <Navigation />
      <main className="px-4 py-12 md:py-16">
        <PartnerDashboardClient />
      </main>
      <Footer />
    </div>
  )
}
