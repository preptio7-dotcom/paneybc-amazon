export const runtime = 'nodejs'
import jwt from 'jsonwebtoken'
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { GET as usersGET } from '@/app/api/admin/users/route'

export async function GET(request: NextRequest) {
  const out: any = { failures: [] }
  try {
    const admin = await prisma.user.findFirst({ where: { role: 'super_admin' }, select: { id: true, email: true, role: true } })
    const token = jwt.sign({ userId: admin!.id, email: admin!.email, role: admin!.role }, process.env.JWT_SECRET || '', { expiresIn: '1h' })
    const origin = new URL(request.url).origin
    const cases = [
      '?page=1&pageSize=5',
      '?q=zainshahid&page=1&pageSize=5',
      '?q=ambassador&page=1&pageSize=5',
      '?page=8&pageSize=50',
      '?studentRole=unpaid&status=active&page=1&pageSize=50',
    ]
    for (const qs of cases) {
      const res = await usersGET(new NextRequest(`${origin}/api/admin/users${qs}`, { headers: { cookie: `token=${token}` } }))
      const body: any = await res.json().catch(() => ({}))
      out.failures.push({ qs, status: res.status, count: body.users?.length, error: body.error })
    }
  } catch (e: any) {
    out.error = e?.message || String(e)
  }
  return NextResponse.json(out)
}
