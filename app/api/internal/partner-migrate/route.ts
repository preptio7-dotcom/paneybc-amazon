export const runtime = "nodejs"
import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
const TOKEN = "preptio-partner-migrate-7f3c9a2e41b8"
export async function POST(request: NextRequest) {
  if (request.headers.get("x-migrate-token") !== TOKEN) return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  try {
    const profiles = await prisma.$queryRawUnsafe(`SELECT id, user_id, status, referral_code, email_verified_at, created_at FROM "influencer_profiles" ORDER BY created_at DESC LIMIT 10`)
    const users = await prisma.$queryRawUnsafe(`SELECT id, email, role, "createdAt" FROM "User" WHERE lower(email)=lower('forgeweb90@gmail.com') LIMIT 5`)
    return NextResponse.json({ profiles, users })
  } catch (e: any) {
    return NextResponse.json({ error: String(e?.message || e) }, { status: 500 })
  }
}
