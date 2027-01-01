export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getActivePartnerSession, getPartnerSession } from '@/lib/partner-auth'
import {
  getActiveAnnouncements,
  getInfluencerFinancials,
  getProgramConfig,
} from '@/lib/partner-program'

export async function GET(request: NextRequest) {
  const session = await getActivePartnerSession(request)
  if (!session) {
    const partner = await getPartnerSession(request)
    if (partner && partner.status !== 'active') {
      return NextResponse.json({ error: 'Partner account not active', status: partner.status }, { status: 403 })
    }
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const [profile, financials, announcements, config, referrals, withdrawals] = await Promise.all([
    prisma.influencerProfile.findUnique({
      where: { id: session.profileId },
      select: {
        referralCode: true,
        whatsappNumber: true,
        socialPlatforms: true,
        socialHandles: true,
        paymentMethod: true,
        accountTitle: true,
        accountNumberOrId: true,
        payoutDetailsUpdatedAt: true,
        status: true,
        createdAt: true,
      },
    }),
    getInfluencerFinancials(session.profileId),
    getActiveAnnouncements(),
    getProgramConfig(),
    prisma.referralTransaction.findMany({
      where: { influencerId: session.profileId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        commissionEarnedPkr: true,
        discountAppliedPkr: true,
        createdAt: true,
        student: { select: { name: true, createdAt: true } },
        plan: { select: { name: true } },
      },
    }),
    prisma.withdrawalRequest.findMany({
      where: { influencerId: session.profileId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        amountPkr: true,
        paymentMethodSnapshot: true,
        accountSnapshot: true,
        status: true,
        rejectionReason: true,
        createdAt: true,
        processedAt: true,
      },
    }),
  ])

  const payoutCooldownMs = 24 * 60 * 60 * 1000
  const lastPayoutEdit = profile?.payoutDetailsUpdatedAt ?? null
  const nextPayoutEditAt = lastPayoutEdit ? new Date(lastPayoutEdit.getTime() + payoutCooldownMs) : null
  const canEditPayoutDetails = !nextPayoutEditAt || nextPayoutEditAt.getTime() <= Date.now()

  return NextResponse.json({
    profile,
    payoutDetails: {
      paymentMethod: profile?.paymentMethod ?? '',
      accountTitle: profile?.accountTitle ?? '',
      accountNumberOrId: profile?.accountNumberOrId ?? '',
      lastUpdatedAt: lastPayoutEdit,
      nextEditAt: canEditPayoutDetails ? null : nextPayoutEditAt,
      canEdit: canEditPayoutDetails,
      cooldownHours: 24,
    },
    financials,
    announcements,
    config,
    referrals: referrals.map((r) => ({
      id: r.id,
      studentName: r.student.name,
      studentJoinedAt: r.student.createdAt,
      convertedAt: r.createdAt,
      planName: r.plan.name,
      discountAppliedPkr: r.discountAppliedPkr,
      commissionEarnedPkr: r.commissionEarnedPkr,
    })),
    withdrawals,
  })
}
