export const runtime = "nodejs"

import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

const TOKEN = "preptio-partner-migrate-7f3c9a2e41b8"

export async function POST(request: NextRequest) {
  if (request.headers.get("x-migrate-token") !== TOKEN) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }
  try {
    const body = await request.json().catch(() => ({} as any))
    const email = String((body as any)?.email || "").trim().toLowerCase()
    if (!email) return NextResponse.json({ error: "email required" }, { status: 400 })

    const rows = await prisma.$queryRawUnsafe(
      `SELECT u.id, u.email, u.name, u.role, u."createdAt",
              ip.id as profile_id, ip.status as partner_status, ip."email_verified_at" as partner_email_verified_at, ip."referral_code"
       FROM "User" u
       LEFT JOIN "influencer_profiles" ip ON ip."user_id" = u.id
       WHERE lower(u.email) = lower($1)
       LIMIT 5`,
      email
    )
    return NextResponse.json({ rows })
  } catch (e: any) {
    return NextResponse.json({ error: String(e?.message || e) }, { status: 500 })
  }
}
