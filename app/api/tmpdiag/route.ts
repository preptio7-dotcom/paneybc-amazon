export const runtime = 'nodejs'
import jwt from 'jsonwebtoken'
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { GET as usersGET } from '@/app/api/admin/users/route'

export async function GET(request: NextRequest) {
  const out: any = {}
  try {
    const admin = await prisma.user.findFirst({
      where: { role: { in: ['super_admin', 'admin'] } },
      select: { id: true, email: true, role: true },
    })
    out.admin = admin
    if (!admin) return NextResponse.json({ error: 'no admin found' }, { status: 500 })
    const token = jwt.sign(
      { userId: admin.id, email: admin.email, role: admin.role },
      process.env.JWT_SECRET || '',
      { expiresIn: '1h' }
    )
    const origin = new URL(request.url).origin
    const cases = [
      '?page=1&pageSize=5',
      '?q=test&page=1&pageSize=5',
      '?page=1&pageSize=5&role=all&studentRole=all&status=all',
    ]
    for (const qs of cases) {
      const req = new NextRequest(`${origin}/api/admin/users${qs}`, {
        headers: { cookie: `token=${token}` },
      })
      try {
        const res = await usersGET(req)
        const text = await res.text()
        out[qs] = { status: res.status, body: text.slice(0, 600) }
      } catch (e: any) {
        out[qs] = { thrown: e?.message || String(e), stack: (e?.stack || '').split('\n').slice(0, 6) }
      }
    }
  } catch (e: any) {
    out.error = e?.message || String(e)
    out.stack = (e?.stack || '').split('\n').slice(0, 8)
  }
  return NextResponse.json(out)
}
