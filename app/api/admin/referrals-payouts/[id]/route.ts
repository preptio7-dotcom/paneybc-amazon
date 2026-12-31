export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdminUser } from '@/lib/admin-auth'
import { createAdminAuditLog } from '@/lib/admin-audit'
import { sendPartnerWithdrawalStatusEmail } from '@/lib/partner-email'
import { hasValidSameOrigin } from '@/lib/csrf'

type Params = { params: Promise<{ id: string }> }

export async function PATCH(request: NextRequest, context: Params) {
  try {
    if (!hasValidSameOrigin(request)) {
      return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 })
    }
    const admin = requireAdminUser(request)
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { id } = await context.params
    const body = await request.json()
    const action = String(body.action || '')
    if (!['mark_paid', 'reject'].includes(action)) {
      return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
    }

    const withdrawal = await prisma.withdrawalRequest.findUnique({
      where: { id },
      include: { influencer: { include: { account: { select: { name: true, email: true } } } } },
    })
    if (!withdrawal) {
      return NextResponse.json({ error: 'Withdrawal request not found' }, { status: 404 })
    }
    if (withdrawal.status !== 'pending') {
      return NextResponse.json({ error: 'Only pending withdrawals can be processed' }, { status: 400 })
    }

    const updated = await prisma.withdrawalRequest.update({
      where: { id },
      data: {
        status: action === 'mark_paid' ? 'paid' : 'rejected',
        rejectionReason: action === 'reject' ? String(body.reason || '').trim() || null : null,
        processedAt: new Date(),
      },
    })

    try {
      const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin).replace(/\/$/, '')
      await sendPartnerWithdrawalStatusEmail({
        email: withdrawal.influencer.account.email,
        name: withdrawal.influencer.account.name,
        amountPkr: withdrawal.amountPkr,
        status: updated.status as 'paid' | 'rejected',
        reason: updated.rejectionReason || undefined,
        dashboardUrl: `${baseUrl}/earn-with-preptio/dashboard`,
      })
    } catch (emailError) {
      console.error('Failed to notify partner about payout status:', emailError)
    }

    await createAdminAuditLog({
      actor: admin,
      action: action === 'mark_paid' ? 'partner_withdrawal_paid' : 'partner_withdrawal_rejected',
      targetType: 'WithdrawalRequest',
      targetId: id,
      metadata: {
        influencerId: withdrawal.influencerId,
        amountPkr: withdrawal.amountPkr,
        reason: updated.rejectionReason,
      },
    })

    return NextResponse.json({ success: true, withdrawal: updated })
  } catch (error: any) {
    console.error('Admin withdrawal PATCH error:', error)
    return NextResponse.json({ error: 'Failed to process withdrawal' }, { status: 500 })
  }
}
