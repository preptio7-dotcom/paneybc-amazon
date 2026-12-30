export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdminUser } from '@/lib/admin-auth'
import { createAdminAuditLog } from '@/lib/admin-audit'
import { getProgramConfig, invalidatePartnerCache, isInactiveByConversionRule } from '@/lib/partner-program'
import { hasValidSameOrigin } from '@/lib/csrf'

/** Deactivates referral codes for active partners with no conversions in the configured window. */
export async function POST(request: NextRequest) {
  try {
    if (!hasValidSameOrigin(request)) {
      return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 })
    }
    const admin = requireAdminUser(request)
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const config = await getProgramConfig()
    const candidates = await prisma.influencerProfile.findMany({
      where: { status: 'active', referralCode: { not: null } },
      select: { id: true, lastConversionAt: true, createdAt: true, referralCode: true },
    })

    const toDeactivate = candidates
      .filter((p) => isInactiveByConversionRule(p, config.inactivityDays))
      .map((p) => p.id)

    if (toDeactivate.length) {
      await prisma.influencerProfile.updateMany({
        where: { id: { in: toDeactivate } },
        data: { referralCode: null },
      })
      invalidatePartnerCache()
    }

    await createAdminAuditLog({
      actor: admin,
      action: 'partner_inactivity_deactivation',
      targetType: 'InfluencerProfile',
      metadata: { inactiveDays: config.inactivityDays, deactivatedCount: toDeactivate.length },
    })

    return NextResponse.json({ success: true, deactivatedCount: toDeactivate.length })
  } catch (error: any) {
    console.error('Partner inactivity cleanup error:', error)
    return NextResponse.json({ error: 'Failed to run inactivity cleanup' }, { status: 500 })
  }
}
