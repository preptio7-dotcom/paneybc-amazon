export const runtime = 'nodejs'
import jwt from 'jsonwebtoken'
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { GET as usersGET } from '@/app/api/admin/users/route'

export async function GET(request: NextRequest) {
  const out: any = {}
  try {
    const admins = await prisma.user.findMany({
      where: { role: { in: ['super_admin', 'admin'] } },
      select: { id: true, email: true, role: true },
    })
    out.admins = admins
    const origin = new URL(request.url).origin
    const cases: string[] = [
      '?q=test&page=1&pageSize=5',
      '?q=%27%20OR%20%271%27=%271&page=1&pageSize=5',
      '?role=influencer&page=1&pageSize=5',
      '?studentRole=paid&status=active&page=1&pageSize=5',
      '?status=banned&page=1&pageSize=5',
    ]
    for (let p = 1; p <= 8; p++) cases.push(`?page=${p}&pageSize=50`)
    for (const admin of admins) {
      const token = jwt.sign(
        { userId: admin.id, email: admin.email, role: admin.role },
        process.env.JWT_SECRET || '',
        { expiresIn: '1h' }
      )
      for (const qs of cases) {
        const req = new NextRequest(`${origin}/api/admin/users${qs}`, {
          headers: { cookie: `token=${token}` },
        })
        try {
          const res = await usersGET(req)
          const body = await res.text()
          if (res.status !== 200) out[`${admin.role} ${qs}`] = { status: res.status, body: body.slice(0, 300) }
        } catch (e: any) {
          out[`${admin.role} ${qs}`] = { thrown: e?.message || String(e) }
        }
      }
    }
    out.done = true
  } catch (e: any) {
    out.error = e?.message || String(e)
    out.stack = (e?.stack || '').split('\n').slice(0, 8)
  }
  return NextResponse.json(out)
}
