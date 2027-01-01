export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getActivePartnerSession } from '@/lib/partner-auth'
import { getInfluencerFinancials, getProgramConfig } from '@/lib/partner-program'
import { sendPartnerWithdrawalRequestAdminEmail } from '@/lib/partner-email'
import { hasValidSameOrigin } from '@/lib/csrf'

export async function POST(request: NextRequest) {
  try {
    if (!hasValidSameOrigin(request)) {
      return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 })
    }
    const session = await getActivePartnerSession(request)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const amountPkr = Number(body.amountPkr)
    const [profile, config, financials] = await Promise.all([
      prisma.influencerProfile.findUnique({ where: { id: session.profileId } }),
      getProgramConfig(),
      getInfluencerFinancials(session.profileId),
    ])
    if (!profile) {
      return NextResponse.json({ error: 'Partner profile not found' }, { status: 404 })
    }
    if (!Number.isInteger(amountPkr) || amountPkr < config.minWithdrawalPkr) {
      return NextResponse.json(
        { error: `Minimum withdrawal is PKR ${config.minWithdrawalPkr}` },
        { status: 400 }
      )
    }
    if (amountPkr > financials.availableBalancePkr) {
      return NextResponse.json(
        { error: 'Requested amount exceeds your Available Balance' },
        { status: 400 }
      )
    }

    const accountSnapshot = [profile.accountTitle, profile.accountNumberOrId].filter(Boolean).join(' · ')
    const withdrawal = await prisma.withdrawalRequest.create({
      data: {
        influencerId: session.profileId,
        amountPkr,
        paymentMethodSnapshot: profile.paymentMethod,
        accountSnapshot,
        status: 'pending',
      },
    })

    try {
      const requestOrigin = new URL(request.url).origin.replace(/\/$/, '')
      const envBase = (process.env.NEXT_PUBLIC_APP_URL || '').replace(/\/$/, '')
      const baseUrl = requestOrigin || envBase
      const adminUsers = await prisma.user.findMany({
        where: { role: { in: ['admin', 'super_admin'] } },
        select: { email: true },
      })
      await sendPartnerWithdrawalRequestAdminEmail({
        influencerName: session.name,
        influencerEmail: session.email,
        whatsappNumber: profile.whatsappNumber,
        amountPkr,
        paymentMethod: profile.paymentMethod,
        accountSnapshot,
        availableBalancePkr: financials.availableBalancePkr - amountPkr,
        requestId: withdrawal.id,
        adminUrl: `${baseUrl}/admin/referrals-payouts`,
        recipients: adminUsers.map((a) => a.email),
      })
    } catch (emailError) {
      console.error('Failed to notify admins about withdrawal request:', emailError)
    }

    return NextResponse.json({
      success: true,
      withdrawal,
      financials: await getInfluencerFinancials(session.profileId),
    })
  } catch (error: any) {
    console.error('Partner withdrawal error:', error)
    return NextResponse.json({ error: 'Failed to submit withdrawal request' }, { status: 500 })
  }
}
