export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdminUser } from '@/lib/admin-auth'

export async function GET(request: NextRequest) {
  try {
    const admin = requireAdminUser(request)
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const [transactions, profiles, withdrawals, pendingCount] = await Promise.all([
      prisma.referralTransaction.findMany({
        orderBy: { createdAt: 'desc' },
        take: 200,
        select: {
          id: true,
          discountAppliedPkr: true,
          commissionEarnedPkr: true,
          createdAt: true,
          student: { select: { name: true, email: true, createdAt: true } },
          influencer: { select: { id: true, referralCode: true, user: { select: { name: true, email: true } } } },
          plan: { select: { name: true } },
        },
      }),
      prisma.influencerProfile.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { name: true, email: true } },
          referralTransactions: { select: { commissionEarnedPkr: true } },
          withdrawalRequests: { select: { amountPkr: true, status: true } },
        },
      }),
      prisma.withdrawalRequest.findMany({
        orderBy: { createdAt: 'desc' },
        take: 200,
        include: {
          influencer: {
            select: {
              referralCode: true,
              user: { select: { name: true, email: true, isBanned: true } },
            },
          },
        },
      }),
      prisma.withdrawalRequest.count({ where: { status: 'pending' } }),
    ])

    const ledger = profiles.map((p) => {
      const totalEarnedPkr = p.referralTransactions.reduce((s, t) => s + t.commissionEarnedPkr, 0)
      const paidPkr = p.withdrawalRequests.filter((w) => w.status === 'paid').reduce((s, w) => s + w.amountPkr, 0)
      const pendingPkr = p.withdrawalRequests.filter((w) => w.status === 'pending').reduce((s, w) => s + w.amountPkr, 0)
      const user = p.user
      return {
        influencerId: p.id,
        name: user?.name ?? '(missing user)',
        email: user?.email ?? '(missing email)',
        status: p.status,
        referralCode: p.referralCode,
        totalEarnedPkr,
        paidPkr,
        duePendingPkr: pendingPkr,
        availableBalancePkr: Math.max(0, totalEarnedPkr - paidPkr - pendingPkr),
        forfeitedPkr: p.forfeitedBalancePkr,
      }
    })

    const summary = {
      totalEarnedPkr: ledger.reduce((s, l) => s + l.totalEarnedPkr, 0),
      totalPaidPkr: ledger.reduce((s, l) => s + l.paidPkr, 0),
      totalDuePendingPkr: ledger.reduce((s, l) => s + l.duePendingPkr, 0),
      totalForfeitedPkr: ledger.reduce((s, l) => s + l.forfeitedPkr, 0),
      totalConversions: transactions.length,
      pendingWithdrawalCount: pendingCount,
    }

    return NextResponse.json({
      summary,
      referrals: transactions.map((t) => ({
        id: t.id,
        studentName: t.student?.name ?? '(unknown)',
        studentEmail: t.student?.email ?? '',
        studentJoinedAt: t.student?.createdAt ?? t.createdAt,
        convertedAt: t.createdAt,
        influencerName: t.influencer?.user?.name ?? '(missing user)',
        influencerEmail: t.influencer?.user?.email ?? '',
        referralCode: t.influencer?.referralCode ?? null,
        planName: t.plan?.name ?? 'Plan',
        discountAppliedPkr: t.discountAppliedPkr,
        commissionEarnedPkr: t.commissionEarnedPkr,
      })),
      ledger,
      payoutQueue: withdrawals.map((w) => ({
        id: w.id,
        influencerId: w.influencerId,
        influencerName: w.influencer?.user?.name ?? '(missing user)',
        influencerEmail: w.influencer?.user?.email ?? '',
        influencerIsBanned: w.influencer?.user?.isBanned ?? false,
        amountPkr: w.amountPkr,
        paymentMethodSnapshot: w.paymentMethodSnapshot,
        accountSnapshot: w.accountSnapshot,
        status: w.status,
        rejectionReason: w.rejectionReason,
        createdAt: w.createdAt,
        processedAt: w.processedAt,
      })),
    })
  } catch (error: any) {
    console.error('Admin referrals-payouts GET error:', error)
    return NextResponse.json({ error: 'Failed to load partner payouts' }, { status: 500 })
  }
}
