export const runtime = 'nodejs'
import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { effectiveAccess } from '@/lib/access'
import { isPaywallEnforced } from '@/lib/paywall-flag'
import { PAYWALL_COPY } from '@/lib/copy'

export async function GET(request: Request) {
  try {
    const currentUser = getCurrentUser(request as any)
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Admins and super-admins are never paywalled.
    if (currentUser.role !== 'student') {
      return NextResponse.json({
        access: 'full',
        enforced: await isPaywallEnforced(),
        rawAccess: 'full',
        paidUntil: null,
        status: 'active',
        locked: false,
        pendingRequest: false,
        latestRequestStatus: null,
        rejectionReason: null,
        copy: PAYWALL_COPY,
      })
    }

    const user = await prisma.user.findUnique({ where: { id: currentUser.userId }, select: { id: true } })
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const [accessRow, hasResults, hasMockSessions, hasPayments, latestRequest] = await Promise.all([
      prisma.userAccess.findUnique({ where: { userId: currentUser.userId } }),
      prisma.testResult.findFirst({ where: { userId: currentUser.userId }, select: { id: true } }),
      prisma.baeMockSession.findFirst({ where: { userId: currentUser.userId, completed: true }, select: { id: true } }),
      prisma.payment.findFirst({ where: { userId: currentUser.userId }, select: { id: true } }),
      prisma.subscriptionRequest.findFirst({
        where: { userId: currentUser.userId },
        orderBy: { createdAt: 'desc' },
        select: { status: true, rejectionReason: true, createdAt: true },
      }),
    ])
    const hasHistory = Boolean(hasResults || hasMockSessions || hasPayments)
    const row = accessRow
      ? { status: accessRow.status as any, paidUntil: accessRow.paidUntil, grandfatheredUntil: accessRow.grandfatheredUntil, hasHistory }
      : null
    const access = effectiveAccess(row, new Date())
    const enforced = await isPaywallEnforced()

    return NextResponse.json({
      access: enforced ? access : 'full',
      enforced,
      rawAccess: access,
      paidUntil: accessRow?.paidUntil ?? null,
      status: accessRow?.status ?? 'pending_payment',
      locked: accessRow?.status === 'locked',
      pendingRequest: latestRequest?.status === 'pending',
      latestRequestStatus: latestRequest?.status ?? null,
      rejectionReason: latestRequest?.status === 'rejected' ? latestRequest.rejectionReason : null,
      copy: PAYWALL_COPY,
    })
  } catch (error: any) {
    console.error('me/access error:', error)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}
