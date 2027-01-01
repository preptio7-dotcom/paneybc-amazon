export const runtime = 'nodejs'
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  const out: any = {}
  try {
    out.databaseUrlHost = (process.env.DATABASE_URL || '').match(/@([^/]+)\//)?.[1] || null
    const cols = await prisma.$queryRawUnsafe(`SELECT column_name::text AS name FROM information_schema.columns WHERE table_name='User' ORDER BY ordinal_position`) as any[]
    out.userColumns = cols.map((c) => c.name)
    out.count = await prisma.user.count({ where: {} })
    const users = await prisma.user.findMany({
      where: {}, orderBy: { createdAt: 'desc' }, skip: 0, take: 5,
      select: { id:true,name:true,email:true,role:true,studentRole:true,degree:true,level:true,institute:true,city:true,studentId:true,phone:true,instituteRating:true,isBanned:true,createdAt:true },
    })
    out.users = users.length
    const ids = users.map(u => u.id)
    out.access = (await prisma.userAccess.findMany({ where: { userId: { in: ids } } })).length
    out.ok = true
  } catch (e: any) {
    out.ok = false
    out.error = e?.message || String(e)
    out.code = e?.code
    out.meta = e?.meta
    out.stack = (e?.stack || '').split('\n').slice(0, 8)
  }
  return NextResponse.json(out)
}
