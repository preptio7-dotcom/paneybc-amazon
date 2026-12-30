import type { Metadata } from 'next'
import { Navigation } from '@/components/navigation'
import { Footer } from '@/components/footer'
import { PartnerPendingClient } from '@/components/partner-pending-client'

export const metadata: Metadata = {
  title: 'Application Under Review | Earn with Preptio',
}

export default function PartnerPendingPage() {
  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-100">
      <Navigation />
      <main className="px-4 py-16">
        <PartnerPendingClient />
      </main>
      <Footer />
    </div>
  )
}
