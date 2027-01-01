export const runtime = 'nodejs'
import jwt from 'jsonwebtoken'
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  const out: any = {}
  try {
    await prisma.$executeRawUnsafe(`ALTER TABLE "influencer_profiles" ADD COLUMN IF NOT EXISTS "payout_details_updated_at" TIMESTAMP(3)`)
    await prisma.$executeRawUnsafe(`UPDATE "influencer_profiles" SET "payout_details_updated_at" = "created_at"`)
    const cols = await prisma.$queryRawUnsafe(`SELECT column_name::text AS name FROM information_schema.columns WHERE table_name='influencer_profiles' AND column_name='payout_details_updated_at'`) as any[]
    out.column = cols

    const origin = new URL(request.url).origin
    const superAdmin = await prisma.user.findFirst({ where: { role: 'super_admin' }, select: { id: true, email: true, role: true } })
    const adminToken = jwt.sign({ userId: superAdmin!.id, email: superAdmin!.email, role: superAdmin!.role }, process.env.JWT_SECRET || '', { expiresIn: '1h' })

    // Unban validation on a non-banned profile (no mutation)
    const activeProfile = await prisma.influencerProfile.findFirst({ where: { status: 'active' }, select: { id: true } })
    if (activeProfile) {
      const r = await fetch(`${origin}/api/admin/influencers/${activeProfile.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', cookie: `token=${adminToken}`, origin },
        body: JSON.stringify({ action: 'unban' }),
      })
      out.unbanNonBanned = { status: r.status, body: await r.json().catch(() => ({})) }
    }

    // Unban happy path on a throwaway banned profile (cleaned up afterwards)
    const suffix = Date.now().toString(36)
    const tmpUser = await prisma.user.create({
      data: {
        email: `tmp-unban-${suffix}@preptio.test`,
        name: 'Tmp Unban Check',
        passwordHash: 'x',
        role: 'influencer',
        influencerProfile: {
          create: {
            whatsappNumber: '0000000000',
            socialPlatforms: ['Instagram'],
            paymentMethod: 'Other',
            accountTitle: 'Tmp',
            accountNumberOrId: '0000',
            agreementAcceptedAt: new Date(),
            status: 'banned',
            referralCode: `TMP${suffix.toUpperCase().slice(-6)}`,
          },
        },
      },
      select: { id: true, influencerProfile: { select: { id: true } } },
    })
    try {
      const r = await fetch(`${origin}/api/admin/influencers/${tmpUser.influencerProfile!.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', cookie: `token=${adminToken}`, origin },
        body: JSON.stringify({ action: 'unban' }),
      })
      out.unbanHappy = { status: r.status, body: await r.json().catch(() => ({})) }
      const after = await prisma.influencerProfile.findUnique({ where: { id: tmpUser.influencerProfile!.id }, select: { status: true, referralCode: true } })
      out.unbanHappy.after = after
    } finally {
      await prisma.influencerProfile.deleteMany({ where: { userId: tmpUser.id } })
      await prisma.user.delete({ where: { id: tmpUser.id } })
    }

    // Payout details on an active partner (temporarily clear cooldown to test both paths; restore afterwards)
    const partnerUser = await prisma.user.findFirst({
      where: { role: 'influencer', influencerProfile: { is: { status: 'active' } } },
      select: { id: true, email: true, influencerProfile: { select: { id: true, paymentMethod: true, accountTitle: true, accountNumberOrId: true, payoutDetailsUpdatedAt: true, createdAt: true } } },
    })
    if (partnerUser?.influencerProfile) {
      const p = partnerUser.influencerProfile
      const partnerToken = jwt.sign({ userId: partnerUser.id, email: partnerUser.email, role: 'influencer' }, process.env.JWT_SECRET || '', { expiresIn: '1h' })
      const dash = await fetch(`${origin}/api/earn-with-preptio/dashboard`, { headers: { cookie: `token=${partnerToken}` } })
      const dashBody: any = await dash.json().catch(() => ({}))
      out.dashboardPayout = { status: dash.status, payoutDetails: dashBody.payoutDetails }

      await prisma.influencerProfile.update({ where: { id: p.id }, data: { payoutDetailsUpdatedAt: null } })
      const payload = { paymentMethod: p.paymentMethod, accountTitle: p.accountTitle, accountNumberOrId: p.accountNumberOrId }
      const r1 = await fetch(`${origin}/api/earn-with-preptio/payout-details`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', cookie: `token=${partnerToken}`, origin },
        body: JSON.stringify(payload),
      })
      out.payoutFirstEdit = { status: r1.status, body: await r1.json().catch(() => ({})) }

      const r2 = await fetch(`${origin}/api/earn-with-preptio/payout-details`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', cookie: `token=${partnerToken}`, origin },
        body: JSON.stringify(payload),
      })
      out.payoutSecondEdit = { status: r2.status, body: await r2.json().catch(() => ({})) }

      await prisma.influencerProfile.update({
        where: { id: p.id },
        data: { ...payload, payoutDetailsUpdatedAt: p.createdAt },
      })
    } else {
      out.dashboardPayout = 'no active partner found'
    }
  } catch (e: any) {
    out.error = e?.message || String(e)
    out.stack = (e?.stack || '').split('\n').slice(0, 6)
  }
  return NextResponse.json(out)
}
