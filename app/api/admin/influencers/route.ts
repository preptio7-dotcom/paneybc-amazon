export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdminUser } from '@/lib/admin-auth'
import { getActivePricingPlan, getProgramConfig } from '@/lib/partner-program'

export async function GET(request: NextRequest) {
  try {
    const admin = requireAdminUser(request)
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const params = request.nextUrl.searchParams
    const page = Math.max(1, parseInt(params.get('page') || '1') || 1)
    const limit = 10
    const status = params.get('status') || 'all'
    const search = (params.get('search') || '').trim()

    const where: any = {}
    if (['pending_verification', 'pending_approval', 'active', 'banned'].includes(status)) {
      where.status = status
    }
    if (search) {
      where.OR = [
        { user: { name: { contains: search, mode: 'insensitive' } } },
        { user: { email: { contains: search, mode: 'insensitive' } } },
        { referralCode: { contains: search.toUpperCase(), mode: 'insensitive' } },
      ]
    }

    const [total, allProfiles, counts, plan, config] = await Promise.all([
      prisma.influencerProfile.count({ where }),
      prisma.influencerProfile.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }],
        include: {
          user: { select: { id: true, name: true, email: true, createdAt: true, isBanned: true } },
          referralTransactions: { select: { commissionEarnedPkr: true } },
          withdrawalRequests: { select: { amountPkr: true, status: true } },
        },
      }),
      prisma.influencerProfile.groupBy({ by: ['status'], _count: { _all: true } }),
      getActivePricingPlan(),
      getProgramConfig(),
    ])

    const countMap = Object.fromEntries(counts.map((c) => [c.status, c._count._all]))
    const profiles = allProfiles.slice((page - 1) * limit, page * limit).map((p) => {
      const totalEarnedPkr = p.referralTransactions.reduce((s, t) => s + t.commissionEarnedPkr, 0)
      const totalWithdrawnPkr = p.withdrawalRequests
        .filter((w) => w.status === 'paid')
        .reduce((s, w) => s + w.amountPkr, 0)
      const withdrawalPendingPkr = p.withdrawalRequests
        .filter((w) => w.status === 'pending')
        .reduce((s, w) => s + w.amountPkr, 0)
      const user = p.user
      return {
        id: p.id,
        userId: p.userId,
        name: user?.name ?? '(missing user)',
        email: user?.email ?? '(missing email)',
        userCreatedAt: user?.createdAt ?? p.createdAt,
        userIsBanned: user?.isBanned ?? false,
        whatsappNumber: p.whatsappNumber,
        socialPlatforms: p.socialPlatforms,
        socialHandles: p.socialHandles,
        status: p.status,
        referralCode: p.referralCode,
        paymentMethod: p.paymentMethod,
        accountTitle: p.accountTitle,
        accountNumberOrId: p.accountNumberOrId,
        emailVerifiedAt: p.emailVerifiedAt,
        agreementAcceptedAt: p.agreementAcceptedAt,
        forfeitedBalancePkr: p.forfeitedBalancePkr,
        lastConversionAt: p.lastConversionAt,
        createdAt: p.createdAt,
        conversionCount: p.referralTransactions.length,
        financials: {
          totalEarnedPkr,
          totalWithdrawnPkr,
          withdrawalPendingPkr,
          availableBalancePkr: Math.max(0, totalEarnedPkr - totalWithdrawnPkr - withdrawalPendingPkr),
        },
      }
    })

    return NextResponse.json({
      influencers: profiles,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      counts: {
        all: Object.values(countMap).reduce((a, b) => a + b, 0),
        pending_approval: countMap.pending_approval ?? 0,
        pending_verification: countMap.pending_verification ?? 0,
        active: countMap.active ?? 0,
        banned: countMap.banned ?? 0,
      },
      plan,
      config,
    })
  } catch (error: any) {
    console.error('Admin influencers GET error:', error)
    return NextResponse.json({ error: 'Failed to load influencers' }, { status: 500 })
  }
}
