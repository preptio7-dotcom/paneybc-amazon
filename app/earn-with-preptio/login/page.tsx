import type { Metadata } from 'next'
import { Navigation } from '@/components/navigation'
import { Footer } from '@/components/footer'
import { PartnerLoginClient } from '@/components/partner-login-client'

export const metadata: Metadata = {
  title: 'Partner Login | Earn with Preptio',
}

export default function PartnerLoginPage() {
  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-100">
      <Navigation />
      <main className="px-4 py-16">
        <PartnerLoginClient />
      </main>
      <Footer />
    </div>
  )
}
