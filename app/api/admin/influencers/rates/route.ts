export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdminUser } from '@/lib/admin-auth'
import { createAdminAuditLog } from '@/lib/admin-audit'
import { getActivePricingPlan, invalidatePartnerCache } from '@/lib/partner-program'
import { sendPartnerBroadcastEmail } from '@/lib/partner-email'
import { hasValidSameOrigin } from '@/lib/csrf'

export async function PATCH(request: NextRequest) {
  try {
    if (!hasValidSameOrigin(request)) {
      return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 })
    }
    const admin = requireAdminUser(request)
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await request.json()
    const plan = await getActivePricingPlan()
    if (!plan) return NextResponse.json({ error: 'No active pricing plan' }, { status: 400 })

    const discount = Number(body.globalDiscountPkr)
    const commission = Number(body.globalCommissionPkr)
    const minWithdrawal = body.minWithdrawalPkr != null ? Number(body.minWithdrawalPkr) : null

    if (!Number.isInteger(discount) || discount < 0 || discount >= plan.basePricePkr) {
      return NextResponse.json(
        { error: `Discount must be between 0 and ${plan.basePricePkr - 1}` },
        { status: 400 }
      )
    }
    if (!Number.isInteger(commission) || commission < 0) {
      return NextResponse.json({ error: 'Commission must be a non-negative whole number' }, { status: 400 })
    }
    if (minWithdrawal !== null && (!Number.isInteger(minWithdrawal) || minWithdrawal < 0)) {
      return NextResponse.json({ error: 'Minimum withdrawal must be a non-negative whole number' }, { status: 400 })
    }

    const updatedPlan = await prisma.pricingPlan.update({
      where: { id: plan.id },
      data: { globalDiscountPkr: discount, globalCommissionPkr: commission },
    })
    if (minWithdrawal !== null) {
      await prisma.programConfig.upsert({
        where: { id: 'default' },
        create: { id: 'default', minWithdrawalPkr: minWithdrawal },
        update: { minWithdrawalPkr: minWithdrawal },
      })
    }

    const changes: string[] = []
    if (discount !== plan.globalDiscountPkr) changes.push(`Student referral discount: PKR ${discount}`)
    if (commission !== plan.globalCommissionPkr) changes.push(`Influencer commission: PKR ${commission} per verified student`)
    if (minWithdrawal !== null) changes.push(`Minimum withdrawal: PKR ${minWithdrawal}`)
    const message = changes.length
      ? `Updated global partner rates. ${changes.join(' · ')}. Changes apply to future signups only; past verified conversions keep their original rates.`
      : 'Global partner rates saved.'

    const announcement = await prisma.announcement.create({
      data: {
        title: 'Partner program rates updated',
        message,
        isActive: true,
      },
    })
    invalidatePartnerCache()

    if (body.notifyPartners === true && changes.length) {
      const activePartners = await prisma.influencerProfile.findMany({
        where: { status: 'active' },
        include: { account: { select: { name: true, email: true } } },
      })
      const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin).replace(/\/$/, '')
      for (const partner of activePartners) {
        await sendPartnerBroadcastEmail({
          email: partner.account.email,
          name: partner.account.name,
          title: announcement.title,
          message: announcement.message,
          dashboardUrl: `${baseUrl}/earn-with-preptio/dashboard`,
        }).catch(() => null)
      }
    }

    await createAdminAuditLog({
      actor: admin,
      action: 'partner_update_rates',
      targetType: 'PricingPlan',
      targetId: updatedPlan.id,
      before: { discount: plan.globalDiscountPkr, commission: plan.globalCommissionPkr },
      after: { discount, commission, minWithdrawal },
    })

    return NextResponse.json({ success: true, plan: updatedPlan, announcement })
  } catch (error: any) {
    console.error('Admin rates PATCH error:', error)
    return NextResponse.json({ error: 'Failed to update partner rates' }, { status: 500 })
  }
}
