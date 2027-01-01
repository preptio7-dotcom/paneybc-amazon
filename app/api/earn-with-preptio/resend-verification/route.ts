export const runtime = "nodejs"

import crypto from "crypto"
import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getPartnerSession } from "@/lib/partner-auth"
import { sendPartnerVerificationEmail } from "@/lib/partner-email"

export async function POST(request: NextRequest) {
  try {
    const session = await getPartnerSession(request)
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    if (session.status !== "pending_verification") {
      return NextResponse.json({ error: "Email is already verified or account is not pending verification" }, { status: 400 })
    }

    const verificationToken = crypto.randomBytes(24).toString("hex")
    const verificationExpires = new Date(Date.now() + 48 * 60 * 60 * 1000)

    await prisma.influencerProfile.update({
      where: { id: session.profileId },
      data: { verificationToken, verificationExpires },
    })

    const requestOrigin = new URL(request.url).origin.replace(/\/$/, "")
    const envBase = (process.env.NEXT_PUBLIC_APP_URL || "").replace(/\/$/, "")
    const baseUrl = requestOrigin || envBase

    await sendPartnerVerificationEmail({
      email: session.email,
      name: session.name,
      verifyUrl: `${baseUrl}/earn-with-preptio/verify?token=${verificationToken}`,
    })

    return NextResponse.json({ success: true, message: "Verification email sent. Please check your inbox." })
  } catch (error: any) {
    console.error("Partner resend verification error:", error)
    return NextResponse.json({ error: "Failed to resend verification email" }, { status: 500 })
  }
}
