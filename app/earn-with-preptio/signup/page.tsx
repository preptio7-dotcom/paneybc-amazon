import type { Metadata } from 'next'
import { Navigation } from '@/components/navigation'
import { Footer } from '@/components/footer'
import { PartnerSignupClient } from '@/components/partner-signup-client'

export const metadata: Metadata = {
  title: 'Apply | Earn with Preptio Partner Program',
  description: 'Apply to become an Earn with Preptio partner and earn commission for verified paid students.',
}

export default function PartnerSignupPage() {
  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-100">
      <Navigation />
      <main className="px-4 py-12 md:py-16">
        <PartnerSignupClient />
      </main>
      <Footer />
    </div>
  )
}
