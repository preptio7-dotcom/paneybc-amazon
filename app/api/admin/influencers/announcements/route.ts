export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdminUser } from '@/lib/admin-auth'
import { createAdminAuditLog } from '@/lib/admin-audit'
import { invalidatePartnerCache } from '@/lib/partner-program'
import { sendPartnerBroadcastEmail } from '@/lib/partner-email'
import { hasValidSameOrigin } from '@/lib/csrf'

export async function GET(request: NextRequest) {
  const admin = requireAdminUser(request)
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const announcements = await prisma.announcement.findMany({ orderBy: { createdAt: 'desc' }, take: 50 })
  return NextResponse.json({ announcements })
}

export async function POST(request: NextRequest) {
  try {
    if (!hasValidSameOrigin(request)) {
      return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 })
    }
    const admin = requireAdminUser(request)
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await request.json()
    const title = String(body.title || '').trim()
    const message = String(body.message || '').trim()
    if (!title || !message) {
      return NextResponse.json({ error: 'Title and message are required' }, { status: 400 })
    }

    const announcement = await prisma.announcement.create({
      data: { title: title.slice(0, 120), message: message.slice(0, 1500), isActive: true },
    })
    invalidatePartnerCache()

    if (body.sendEmail === true) {
      const partners = await prisma.influencerProfile.findMany({
        where: { status: 'active' },
        include: { account: { select: { name: true, email: true } } },
      })
      const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin).replace(/\/$/, '')
      for (const partner of partners) {
        await sendPartnerBroadcastEmail({
          email: partner.account.email,
          name: partner.account.name,
          title,
          message,
          dashboardUrl: `${baseUrl}/earn-with-preptio/dashboard`,
        }).catch(() => null)
      }
    }

    await createAdminAuditLog({
      actor: admin,
      action: 'partner_announcement_create',
      targetType: 'Announcement',
      targetId: announcement.id,
      metadata: { title, sendEmail: body.sendEmail === true },
    })
    return NextResponse.json({ success: true, announcement })
  } catch (error: any) {
    console.error('Announcement POST error:', error)
    return NextResponse.json({ error: 'Failed to create announcement' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    if (!hasValidSameOrigin(request)) {
      return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 })
    }
    const admin = requireAdminUser(request)
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const id = request.nextUrl.searchParams.get('id') || ''
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })
    await prisma.announcement.delete({ where: { id } })
    invalidatePartnerCache()
    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Announcement DELETE error:', error)
    return NextResponse.json({ error: 'Failed to delete announcement' }, { status: 500 })
  }
}
