export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const token = request.nextUrl.searchParams.get('token') || ''
    if (!token || token.length < 20) {
      return NextResponse.json({ error: 'Invalid verification link' }, { status: 400 })
    }

    const profile = await prisma.influencerProfile.findFirst({
      where: { verificationToken: token },
      include: { account: { select: { name: true, email: true } } },
    })

    if (!profile || !profile.verificationExpires || profile.verificationExpires.getTime() < Date.now()) {
      return NextResponse.json({ error: 'This verification link is invalid or has expired' }, { status: 400 })
    }

    const updated = await prisma.influencerProfile.update({
      where: { id: profile.id },
      data: {
        emailVerifiedAt: new Date(),
        status: profile.status === 'pending_verification' ? 'pending_approval' : profile.status,
        verificationToken: null,
        verificationExpires: null,
      },
    })

    return NextResponse.json({
      success: true,
      name: profile.account.name,
      email: profile.account.email,
      status: updated.status,
    })
  } catch (error: any) {
    console.error('Partner email verification error:', error)
    return NextResponse.json({ error: 'Failed to verify email' }, { status: 500 })
  }
}
