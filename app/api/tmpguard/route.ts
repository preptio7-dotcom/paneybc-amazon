export const runtime = 'nodejs'
import jwt from 'jsonwebtoken'
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  const out: any = {}
  try {
    const admin = await prisma.user.findFirst({ where: { role: 'super_admin' }, select: { id: true, email: true, role: true } })
    const token = jwt.sign({ userId: admin!.id, email: admin!.email, role: 'influencer' }, process.env.JWT_SECRET || '', { expiresIn: '1h' })
    const origin = new URL(request.url).origin
    for (const p of ['/dashboard', '/test/foa', '/api/dashboard/stats', '/earn-with-preptio/dashboard']) {
      const res = await fetch(`${origin}${p}`, { headers: { cookie: `token=${token}` }, redirect: 'manual' })
      out[p] = { status: res.status, location: res.headers.get('location') }
    }
  } catch (e: any) {
    out.error = e?.message || String(e)
  }
  return NextResponse.json(out)
}
