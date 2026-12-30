export const runtime = 'nodejs'
import { NextResponse } from 'next/server'
import { getPublicPricing } from '@/lib/public-pricing'

export async function GET() {
  const { onetimePkr, paywallEnabled } = await getPublicPricing()

  return NextResponse.json({
    onetimePkr,
    // Legacy fields kept so older clients don't show stale/hard-coded values mid-deploy.
    monthlyPkr: onetimePkr,
    yearlyPkr: onetimePkr,
    // Lets public pages hide grandfather countdown banners when the beta
    // paywall is switched off.
    paywallEnabled,
  })
}
