export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { getPartnerSession } from '@/lib/partner-auth'

export async function GET(request: NextRequest) {
  const session = await getPartnerSession(request)
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  return NextResponse.json({
    name: session.name,
    email: session.email,
    status: session.status,
    referralCode: session.referralCode,
  })
}
