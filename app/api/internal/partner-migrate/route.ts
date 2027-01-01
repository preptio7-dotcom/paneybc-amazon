export const runtime = "nodejs"
import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
const TOKEN = "preptio-partner-migrate-7f3c9a2e41b8"
export async function POST(request: NextRequest) {
  if (request.headers.get("x-migrate-token") !== TOKEN) return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  try {
    const cols = await prisma.$queryRawUnsafe(`
      SELECT column_name, is_nullable, column_default, data_type, udt_name
      FROM information_schema.columns
      WHERE table_name = 'influencer_profiles'
      ORDER BY ordinal_position
    `)
    return NextResponse.json({ cols })
  } catch (e: any) {
    return NextResponse.json({ error: String(e?.message || e) }, { status: 500 })
  }
}
