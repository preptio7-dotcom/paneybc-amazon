export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { uploadBufferToR2 } from '@/lib/r2-storage'
import { getPrices } from '@/lib/admin-paywall'
import { findActiveInfluencerByCode, getActivePricingPlan } from '@/lib/partner-program'
import { sendNewSubscriptionRequestEmail } from '@/lib/email-service'
import crypto from 'crypto'

export async function POST(request: NextRequest) {
  try {
    const decoded = getCurrentUser(request)

    if (!decoded) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Parse form data
    const formData = await request.formData()
    const plan = formData.get('plan') as string
    const paymentMethodId = formData.get('paymentMethodId') as string
    const paymentProofFile = formData.get('paymentProofFile') as File
    const paymentDetails = formData.get('paymentDetails') as string
    const referralCode = String(formData.get('referralCode') || '').trim().toUpperCase()

    // Validation
    if (!plan || !['one_month', 'lifetime'].includes(plan)) {
      return NextResponse.json({ error: 'Invalid plan' }, { status: 400 })
    }

    if (!paymentMethodId) {
      return NextResponse.json({ error: 'Payment method is required' }, { status: 400 })
    }

    if (!paymentProofFile) {
      return NextResponse.json({ error: 'Payment proof is required' }, { status: 400 })
    }

    // Validate file size (max 5MB)
    if (paymentProofFile.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: 'File size must be less than 5MB' }, { status: 400 })
    }

    // Verify payment method exists
    const paymentMethod = await prisma.paymentMethod.findUnique({
      where: { id: paymentMethodId },
    })

    if (!paymentMethod || !paymentMethod.isActive) {
      return NextResponse.json({ error: 'Invalid payment method' }, { status: 400 })
    }

    // Check if user already has a pending request
    const existingRequest = await prisma.subscriptionRequest.findFirst({
      where: {
        userId: decoded.userId,
        status: 'pending',
      },
    })

    if (existingRequest) {
      return NextResponse.json(
        { error: 'You already have a pending subscription request. Please wait for admin approval.' },
        { status: 400 }
      )
    }

    // Validate referral code and lock in plan-based discount/rates for this checkout.
    let referral: Awaited<ReturnType<typeof findActiveInfluencerByCode>> = null
    let activePlan: Awaited<ReturnType<typeof getActivePricingPlan>> = null
    if (referralCode) {
      ;[referral, activePlan] = await Promise.all([
        findActiveInfluencerByCode(referralCode),
        getActivePricingPlan(),
      ])
      if (!referral || !activePlan) {
        return NextResponse.json(
          { error: 'This referral code is invalid or inactive' },
          { status: 400 }
        )
      }
    }

    // Read file as buffer
    const bytes = await paymentProofFile.arrayBuffer()
    const buffer = Buffer.from(bytes)
    
    // Generate unique filename for R2
    const fileExtension = paymentProofFile.name.split('.').pop() || 'bin'
    const fileName = paymentProofFile.name
    const uniqueKey = `subscription-proofs/${crypto.randomBytes(16).toString('hex')}.${fileExtension}`
    
    // Upload to Cloudflare R2
    const paymentProofUrl = await uploadBufferToR2({
      key: uniqueKey,
      body: buffer,
      contentType: paymentProofFile.type || 'application/octet-stream',
      cacheControl: 'public, max-age=31536000', // Cache for 1 year
    })

    // Create subscription request with R2 URL
    const subscriptionRequest = await (prisma.subscriptionRequest.create as any)({
      data: {
        userId: decoded.userId,
        plan: plan as 'one_month' | 'lifetime',
        paymentProofUrl,
        paymentMethod: paymentMethod.displayName,
        status: 'pending',
        referralCode: referral?.referralCode ?? null,
        influencerId: referral?.id ?? null,
        pricingPlanId: activePlan?.id ?? null,
        discountAppliedPkr: activePlan?.globalDiscountPkr ?? 0,
        additionalInfo: activePlan
          ? {
              planName: activePlan.name,
              basePricePkr: activePlan.basePricePkr,
              discountAppliedPkr: activePlan.globalDiscountPkr,
              expectedAmountPkr: activePlan.studentPricePkr,
              commissionEarnedPkr: activePlan.globalCommissionPkr,
              referralCode: referral?.referralCode,
            }
          : null,
      },
      include: { user: { select: { name: true, email: true } } },
    })

    // Notify the admin inbox so access can be approved quickly. A failed
    // email never fails the student's request.
    try {
      const { onetimePkr } = await getPrices()
      const expectedAmountPkr = activePlan ? activePlan.studentPricePkr : onetimePkr
      const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin).replace(/\/$/, '')
      const paymentAccount =
        [paymentMethod.accountTitle, paymentMethod.accountNumberOrId].filter(Boolean).join(' · ') ||
        paymentMethod.displayName
      const adminUsers = await prisma.user
        .findMany({
          where: { role: { in: ['admin', 'super_admin'] } },
          select: { email: true },
          orderBy: { createdAt: 'asc' },
        })
        .catch(() => [])
      await sendNewSubscriptionRequestEmail({
        userName: subscriptionRequest.user?.name || 'Student',
        userEmail: subscriptionRequest.user?.email || '',
        amountPkr: expectedAmountPkr,
        paymentMethod: paymentMethod.displayName,
        paymentAccount,
        paymentDetails: [paymentDetails, referral ? `Referral code: ${referral.referralCode}` : '']
          .filter(Boolean)
          .join(' · ') || undefined,
        requestId: subscriptionRequest.id,
        adminUrl: `${baseUrl}/admin/subscriptions`,
        recipients: adminUsers.map((admin) => admin.email),
      })
    } catch (emailError) {
      console.error('Failed to notify admin about subscription request:', emailError)
    }

    return NextResponse.json({
      success: true,
      message: 'Subscription request submitted successfully',
      requestId: subscriptionRequest.id,
    })
  } catch (error: any) {
    console.error('Error creating subscription request:', error)
    
    // Return generic error message to user (don't expose internal paths)
    return NextResponse.json(
      { error: 'Failed to submit subscription request. Please try again later.' },
      { status: 500 }
    )
  }
}
