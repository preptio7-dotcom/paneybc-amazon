export const runtime = "nodejs"
import { NextRequest, NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { prisma } from "@/lib/prisma"
const TOKEN = "preptio-partner-migrate-7f3c9a2e41b8"

export async function POST(request: NextRequest) {
  if (request.headers.get("x-migrate-token") !== TOKEN) return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  try {
    const body = await request.json().catch(() => ({} as any))
    const email = String((body as any)?.email || "").trim().toLowerCase()
    const profileId = String((body as any)?.profileId || "").trim()
    const name = String((body as any)?.name || "Partner").trim() || "Partner"
    if (!email || !profileId) return NextResponse.json({ error: "email and profileId required" }, { status: 400 })

    const result = await prisma.$transaction(async (tx) => {
      const profileRows = await tx.$queryRawUnsafe<any[]>(`SELECT id, user_id, status FROM "influencer_profiles" WHERE id = $1 LIMIT 1`, profileId)
      const profile = profileRows[0]
      if (!profile) throw new Error("Profile not found")
      if (profile.user_id) {
        return { linked: true, userId: profile.user_id, note: "already linked" }
      }

      const existing = await tx.user.findFirst({ where: { email: { equals: email, mode: "insensitive" } }, select: { id: true, role: true } })
      let userId = existing?.id
      if (!userId) {
        const hashed = await bcrypt.hash(`tmp-${Date.now()}-${Math.random()}`, 12)
        const user = await tx.user.create({
          data: { name, email, password: hashed, role: "influencer" as any }
        })
        userId = user.id
      } else {
        await tx.user.update({ where: { id: userId }, data: { role: "influencer" as any } })
      }

      await tx.$executeRawUnsafe(`UPDATE "influencer_profiles" SET "user_id" = $1, "updated_at" = CURRENT_TIMESTAMP WHERE id = $2 AND "user_id" IS NULL`, userId, profileId)
      return { linked: true, userId, createdUser: !existing }
    })

    return NextResponse.json(result)
  } catch (e: any) {
    return NextResponse.json({ error: String(e?.message || e) }, { status: 500 })
  }
}
