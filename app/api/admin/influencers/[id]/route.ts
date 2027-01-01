export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdminUser } from '@/lib/admin-auth'
import { createAdminAuditLog } from '@/lib/admin-audit'
import { generateReferralCode, getInfluencerFinancials, invalidatePartnerCache } from '@/lib/partner-program'
import { sendPartnerApprovalEmail } from '@/lib/partner-email'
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

    const profile = await prisma.influencerProfile.findUnique({
      where: { id },
      include: { user: { select: { id: true, name: true, email: true } } },
    })
    if (!profile) {
      return NextResponse.json({ error: 'Influencer not found' }, { status: 404 })
    }

    let updateData: any = {}
    let auditAction = 'partner_' + action

    if (action === 'authorize' || action === 'unban') {
      if (action === 'authorize' && profile.status === 'banned') {
        return NextResponse.json({ error: 'Use Unban to restore a banned partner' }, { status: 400 })
      }
      if (action === 'unban' && profile.status !== 'banned') {
        return NextResponse.json({ error: 'Only banned influencers can be unbanned' }, { status: 400 })
      }
      let code = profile.referralCode
      if (!code) {
        for (let attempt = 0; attempt < 8; attempt++) {
          const candidate = generateReferralCode(profile.user.name)
          const exists = await prisma.influencerProfile.findUnique({ where: { referralCode: candidate }, select: { id: true } })
          if (!exists) {
            code = candidate
            break
          }
        }
      }
      updateData = { status: 'active', referralCode: code }
    } else if (action === 'ban') {
      const financials = await getInfluencerFinancials(id)
      // Pending/available commission is forfeited; historical transactions and payouts remain intact.
      updateData = {
        status: 'banned',
        forfeitedBalancePkr: profile.forfeitedBalancePkr + financials.availableBalancePkr,
      }
    } else if (action === 'assign_code') {
      const code = String(body.referralCode || '').trim().toUpperCase()
      if (!/^[A-Z0-9]{4,24}$/.test(code)) {
        return NextResponse.json(
          { error: 'Referral code must be 4–24 letters or numbers' },
          { status: 400 }
        )
      }
      const existing = await prisma.influencerProfile.findUnique({
        where: { referralCode: code },
        select: { id: true },
      })
      if (existing && existing.id !== id) {
        return NextResponse.json({ error: 'That referral code is already in use' }, { status: 400 })
      }
      updateData = { referralCode: code }
      auditAction = 'partner_assign_code'
    } else if (action === 'delete') {
      await prisma.user.delete({ where: { id: profile.userId } })
      invalidatePartnerCache()
      await createAdminAuditLog({
        actor: admin,
        action: 'partner_delete',
        targetType: 'InfluencerProfile',
        targetId: id,
        metadata: { email: profile.user.email },
      })
      return NextResponse.json({ success: true, message: 'Influencer deleted' })
    } else {
      return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
    }

    const updated = await prisma.influencerProfile.update({
      where: { id },
      data: updateData,
    })
    invalidatePartnerCache()

    if (action === 'authorize') {
      try {
        const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin).replace(/\/$/, '')
        await sendPartnerApprovalEmail({
          email: profile.user.email,
          name: profile.user.name,
          referralCode: updated.referralCode || '',
          dashboardUrl: `${baseUrl}/earn-with-preptio/dashboard`,
        })
      } catch (emailError) {
        console.error('Failed to send partner approval email:', emailError)
      }
    }

    await createAdminAuditLog({
      actor: admin,
      action: auditAction,
      targetType: 'InfluencerProfile',
      targetId: id,
      before: { status: profile.status, referralCode: profile.referralCode },
      after: { status: updated.status, referralCode: updated.referralCode },
      metadata: { action },
    })

    return NextResponse.json({ success: true, influencer: updated })
  } catch (error: any) {
    console.error('Admin influencer PATCH error:', error)
    return NextResponse.json({ error: 'Failed to update influencer' }, { status: 500 })
  }
}
