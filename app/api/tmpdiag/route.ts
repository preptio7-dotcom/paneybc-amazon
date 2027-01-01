export const runtime = 'nodejs'
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  const out: any = {}
  try {
    out.before = await prisma.$queryRawUnsafe(`SELECT "id", "email", "studentRole"::text AS "studentRole" FROM "User" WHERE "studentRole"::text NOT IN ('user','paid','unpaid')`)
    const res = await prisma.$executeRawUnsafe(`UPDATE "User" SET "studentRole" = 'unpaid' WHERE "studentRole"::text NOT IN ('user','paid','unpaid')`)
    out.updated = res
    out.after = await prisma.$queryRawUnsafe(`SELECT "studentRole"::text AS "studentRole", count(*)::int AS n FROM "User" GROUP BY "studentRole"::text`)
  } catch (e: any) {
    out.error = e?.message || String(e)
  }
  return NextResponse.json(out)
}
