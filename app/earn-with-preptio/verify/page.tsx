import type { Metadata } from 'next'
import { Navigation } from '@/components/navigation'
import { Footer } from '@/components/footer'
import { PartnerVerifyClient } from '@/components/partner-verify-client'

export const metadata: Metadata = {
  title: 'Verify Partner Email | Earn with Preptio',
}

export default async function PartnerVerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>
}) {
  const { token = '' } = await searchParams
  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-100">
      <Navigation />
      <main className="px-4 py-16">
        <PartnerVerifyClient token={token} />
      </main>
      <Footer />
    </div>
  )
}
