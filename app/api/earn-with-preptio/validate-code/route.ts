export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { findActiveInfluencerByCode, getActivePricingPlan } from '@/lib/partner-program'

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code') || ''
  const [influencer, plan] = await Promise.all([
    findActiveInfluencerByCode(code),
    getActivePricingPlan(),
  ])

  if (!influencer || !plan) {
    return NextResponse.json({ valid: false, error: 'Invalid or inactive referral code' }, { status: 404 })
  }

  return NextResponse.json({
    valid: true,
    code: influencer.referralCode,
    influencerName: influencer.account.name,
    planId: plan.id,
    planName: plan.name,
    basePricePkr: plan.basePricePkr,
    discountPkr: plan.globalDiscountPkr,
    studentPricePkr: plan.studentPricePkr,
  })
}
