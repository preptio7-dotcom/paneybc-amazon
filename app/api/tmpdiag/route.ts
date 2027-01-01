export const runtime = 'nodejs'
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { effectiveAccess } from '@/lib/access'

export async function GET(request: NextRequest) {
  const out: any = {}
  try {
    out.distinctRoles = await prisma.$queryRawUnsafe(`SELECT "role"::text AS r, count(*)::int AS n FROM "User" GROUP BY "role"::text`)
    out.distinctStudentRoles = await prisma.$queryRawUnsafe(`SELECT "studentRole"::text AS r, count(*)::int AS n FROM "User" GROUP BY "studentRole"::text`)
    const rows = await prisma.user.findMany({
      where: {}, orderBy: { createdAt: 'desc' }, skip: 350, take: 50,
      select: { id:true,name:true,email:true,role:true,studentRole:true,degree:true,level:true,institute:true,city:true,studentId:true,phone:true,instituteRating:true,isBanned:true,createdAt:true },
    })
    out.rows = rows.length
    const ids = rows.map(u => u.id)
    const acc = await prisma.userAccess.findMany({ where: { userId: { in: ids } } })
    out.access = acc.length
    const map = new Map(acc.map(a => [a.userId, a]))
    const now = new Date()
    for (const u of rows) {
      const ar = map.get(u.id)
      effectiveAccess(ar ? { status: ar.status as any, paidUntil: ar.paidUntil, grandfatheredUntil: ar.grandfatheredUntil } : null, now)
    }
    out.ok = true
  } catch (e: any) {
    out.ok = false
    out.error = e?.message || String(e)
    out.code = e?.code
    out.meta = e?.meta
    out.stack = (e?.stack || '').split('\n').slice(0, 10)
  }
  return NextResponse.json(out)
}
