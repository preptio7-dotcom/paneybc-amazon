export const runtime = 'nodejs'

import crypto from 'crypto'
import bcryptjs from 'bcryptjs'
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { sendPartnerVerificationEmail } from '@/lib/partner-email'
import { hasValidSameOrigin } from '@/lib/csrf'
import { detectSuspiciousInput, sanitizeEmail } from '@/lib/security-input'
import { enforceIpRateLimit, rateLimitExceededResponse } from '@/lib/rate-limit'
import { getIpAccess, getRequestIpAddress } from '@/lib/ip-security'

export async function POST(request: NextRequest) {
  try {
    if (!hasValidSameOrigin(request)) {
      return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 })
    }
    const ipAddress = getRequestIpAddress(request)
    const ipAccess = await getIpAccess(ipAddress)
    if (!ipAccess.isWhitelisted) {
      const rate = await enforceIpRateLimit(request, {
        scope: 'partner-signup',
        maxRequests: 10,
        windowSeconds: 600,
      })
      if (!rate.allowed) {
        return rateLimitExceededResponse('partner signup attempts', rate.retryAfterSeconds)
      }
    }

    const body = await request.json()
    const email = sanitizeEmail(String(body.email || '').toLowerCase().trim())
    const password = String(body.password || '')
    const name = String(body.name || '').trim()
    const whatsappNumber = String(body.whatsappNumber || '').trim()
    const platformsRaw = Array.isArray(body.socialPlatforms) ? body.socialPlatforms : []
    const socialPlatforms = platformsRaw.map((p: unknown) => String(p).trim()).filter(Boolean).slice(0, 10)
    const socialHandles = typeof body.socialHandles === 'string' ? body.socialHandles.trim() : ''
    const paymentMethod = String(body.paymentMethod || '').trim()
    const accountTitle = String(body.accountTitle || '').trim()
    const accountNumberOrId = String(body.accountNumberOrId || '').trim()

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Enter a valid email address' }, { status: 400 })
    }
    if (password.length < 8) {
      return NextResponse.json({ error: 'Password must be at least 8 characters' }, { status: 400 })
    }
    if (name.length < 2 || name.length > 60) {
      return NextResponse.json({ error: 'Enter a username between 2 and 60 characters' }, { status: 400 })
    }
    if (whatsappNumber.replace(/\D/g, '').length < 10) {
      return NextResponse.json({ error: 'Enter a valid WhatsApp number' }, { status: 400 })
    }
    if (socialPlatforms.length === 0) {
      return NextResponse.json({ error: 'Select at least one social platform' }, { status: 400 })
    }
    if (!paymentMethod || !accountTitle || !accountNumberOrId) {
      return NextResponse.json({ error: 'Complete your payout method, account title and account/IBAN' }, { status: 400 })
    }
    if (body.agreementAccepted !== true) {
      return NextResponse.json({ error: 'You must accept the Partner Agreement to apply' }, { status: 400 })
    }

    const suspicious = detectSuspiciousInput({ name, whatsappNumber, socialHandles, accountTitle, accountNumberOrId })
    if (suspicious) {
      return NextResponse.json({ error: 'Invalid characters in submitted details' }, { status: 400 })
    }

    const [existingStudent, existingPartner] = await Promise.all([
      prisma.user.findUnique({ where: { email }, select: { id: true } }),
      prisma.influencerAccount.findUnique({ where: { email }, select: { id: true } }),
    ])
    if (existingStudent) {
      return NextResponse.json(
        { error: 'A student account already uses this email. Partner accounts require a separate email from student accounts.' },
        { status: 409 }
      )
    }
    if (existingPartner) {
      return NextResponse.json(
        { error: 'A partner account with this email already exists. Please log in instead.' },
        { status: 409 }
      )
    }

    const passwordHash = await bcryptjs.hash(password, 12)
    const verificationToken = crypto.randomBytes(24).toString('hex')
    const verificationExpires = new Date(Date.now() + 48 * 60 * 60 * 1000)

    // Partner accounts are stored separately from student `User` rows. Creating
    // an influencer application must never create a student account or any
    // student access/paywall bypass.
    await prisma.$transaction(async (tx) => {
      const account = await tx.influencerAccount.create({
        data: {
          email,
          password: passwordHash,
          name,
        },
      })
      await tx.influencerProfile.create({
        data: {
          influencerId: account.id,
          whatsappNumber,
          socialPlatforms,
          socialHandles: socialHandles || null,
          agreementAcceptedAt: new Date(),
          status: 'pending_verification',
          verificationToken,
          verificationExpires,
          paymentMethod,
          accountTitle,
          accountNumberOrId,
        },
      })
    })

    try {
      const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin).replace(/\/$/, '')
      await sendPartnerVerificationEmail({
        email,
        name,
        verifyUrl: `${baseUrl}/earn-with-preptio/verify?token=${verificationToken}`,
      })
    } catch (emailError) {
      console.error('Failed to send partner verification email:', emailError)
    }

    return NextResponse.json({
      success: true,
      message: 'Application submitted. Please verify your email to continue.',
    })
  } catch (error: any) {
    console.error('Partner signup error:', error)
    const message =
      error?.code === 'P2002'
        ? 'An account with this email or details already exists.'
        : error?.message || 'Failed to submit partner application'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
