export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getActivePartnerSession, getPartnerSession } from '@/lib/partner-auth'
import { invalidatePartnerCache } from '@/lib/partner-program'
import { detectSuspiciousInput } from '@/lib/security-input'
import { hasValidSameOrigin } from '@/lib/csrf'

const PAYOUT_METHODS = ['Bank Transfer', 'Easypaisa', 'JazzCash', 'Nayapay', 'SadaPay', 'Other']
const COOLDOWN_MS = 24 * 60 * 60 * 1000

export async function PATCH(request: NextRequest) {
  try {
    if (!hasValidSameOrigin(request)) {
      return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 })
    }
    const session = await getActivePartnerSession(request)
    if (!session) {
      const partner = await getPartnerSession(request)
      if (partner && partner.status !== 'active') {
        return NextResponse.json({ error: 'Partner account not active', status: partner.status }, { status: 403 })
      }
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const profile = await prisma.influencerProfile.findUnique({
      where: { id: session.profileId },
      select: {
        payoutDetailsUpdatedAt: true,
      },
    })
    if (!profile) {
      return NextResponse.json({ error: 'Partner profile not found' }, { status: 404 })
    }

    const lastEdit = profile.payoutDetailsUpdatedAt
    if (lastEdit) {
      const nextEditAt = new Date(lastEdit.getTime() + COOLDOWN_MS)
      if (nextEditAt.getTime() > Date.now()) {
        const hoursRemaining = Math.ceil((nextEditAt.getTime() - Date.now()) / (60 * 60 * 1000))
        return NextResponse.json(
          {
            error: `Payout details can be changed once every 24 hours. Try again in ${hoursRemaining} hour(s).`,
            nextEditAt: nextEditAt.toISOString(),
            hoursRemaining,
          },
          { status: 429 }
        )
      }
    }

    const body = await request.json()
    const paymentMethod = String(body.paymentMethod || '').trim()
    const accountTitle = String(body.accountTitle || '').trim()
    const accountNumberOrId = String(body.accountNumberOrId || '').trim()

    if (!PAYOUT_METHODS.includes(paymentMethod)) {
      return NextResponse.json({ error: 'Select a valid payment method' }, { status: 400 })
    }
    if (!accountTitle || accountTitle.length > 120) {
      return NextResponse.json({ error: 'Enter a valid account title (max 120 characters)' }, { status: 400 })
    }
    if (!accountNumberOrId || accountNumberOrId.length > 120) {
      return NextResponse.json({ error: 'Enter a valid account number / IBAN / wallet ID' }, { status: 400 })
    }
    if (detectSuspiciousInput({ accountTitle, accountNumberOrId })) {
      return NextResponse.json({ error: 'Invalid characters in submitted details' }, { status: 400 })
    }

    const updatedAt = new Date()
    const updated = await prisma.influencerProfile.update({
      where: { id: session.profileId },
      data: {
        paymentMethod,
        accountTitle,
        accountNumberOrId,
        payoutDetailsUpdatedAt: updatedAt,
      },
      select: {
        paymentMethod: true,
        accountTitle: true,
        accountNumberOrId: true,
        payoutDetailsUpdatedAt: true,
      },
    })
    invalidatePartnerCache()

    return NextResponse.json({
      success: true,
      payoutDetails: {
        paymentMethod: updated.paymentMethod,
        accountTitle: updated.accountTitle,
        accountNumberOrId: updated.accountNumberOrId,
        lastUpdatedAt: updated.payoutDetailsUpdatedAt,
        nextEditAt: new Date(updatedAt.getTime() + COOLDOWN_MS).toISOString(),
        canEdit: false,
        cooldownHours: 24,
      },
    })
  } catch (error: any) {
    console.error('Partner payout details update error:', error)
    return NextResponse.json({ error: 'Failed to update payout details' }, { status: 500 })
  }
}
