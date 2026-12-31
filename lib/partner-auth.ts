import { NextRequest } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export type PartnerSession = {
  userId: string
  email: string
  profileId: string
  referralCode: string | null
  status: 'pending_verification' | 'pending_approval' | 'active' | 'banned'
  name: string
}

/**
 * Strict account separation: influencers are not students. Returns a session
 * only when the JWT role is `influencer` and the account is not banned.
 */
export async function getPartnerSession(request: NextRequest): Promise<PartnerSession | null> {
  const decoded = getCurrentUser(request)
  if (!decoded || decoded.role !== 'influencer') return null

  const account = await prisma.influencerAccount.findUnique({
    where: { id: decoded.userId },
    select: {
      id: true,
      email: true,
      name: true,
      profile: {
        select: { id: true, status: true, referralCode: true },
      },
    },
  })
  if (!account || !account.profile) return null

  return {
    userId: account.id,
    email: account.email,
    name: account.name,
    profileId: account.profile.id,
    status: account.profile.status,
    referralCode: account.profile.referralCode,
  }
}

/** Active influencer only — used by the partner dashboard and withdrawal APIs. */
export async function getActivePartnerSession(request: NextRequest): Promise<PartnerSession | null> {
  const session = await getPartnerSession(request)
  if (!session || session.status !== 'active') return null
  return session
}
