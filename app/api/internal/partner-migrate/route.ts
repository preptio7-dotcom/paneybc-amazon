export const runtime = "nodejs"
import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
const TOKEN = "preptio-partner-migrate-7f3c9a2e41b8"
export async function POST(request: NextRequest) {
  if (request.headers.get("x-migrate-token") !== TOKEN) return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  try {
    const before = await prisma.$queryRawUnsafe(`SELECT id::text, user_id::text, influencer_id::text, status::text, referral_code::text FROM "influencer_profiles" ORDER BY created_at DESC LIMIT 10`)
    const stmts = [
      `ALTER TABLE "influencer_profiles" ALTER COLUMN "influencer_id" DROP NOT NULL`,
      `UPDATE "influencer_profiles" SET "user_id" = "influencer_id" WHERE "user_id" IS NULL AND "influencer_id" IS NOT NULL`,
      `UPDATE "influencer_profiles" SET "influencer_id" = "user_id" WHERE "influencer_id" IS NULL AND "user_id" IS NOT NULL`,
    ]
    const results: any[] = []
    for (const s of stmts) { try { await prisma.$executeRawUnsafe(s); results.push({ok:true}) } catch(e:any){ results.push({ok:false, err:String(e?.message||e).slice(0,200)}) } }
    const after = await prisma.$queryRawUnsafe(`SELECT id::text, user_id::text, influencer_id::text, status::text, referral_code::text FROM "influencer_profiles" ORDER BY created_at DESC LIMIT 10`)
    return NextResponse.json({ before, results, after })
  } catch (e: any) {
    return NextResponse.json({ error: String(e?.message || e) }, { status: 500 })
  }
}
