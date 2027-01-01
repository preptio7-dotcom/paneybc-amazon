import crypto from 'crypto'
import { prisma } from '@/lib/prisma'
import { invalidateCache, withCache } from '@/lib/cache'

export type ActivePlan = {
  id: string
  name: string
  basePricePkr: number
  globalDiscountPkr: number
  globalCommissionPkr: number
  studentPricePkr: number
}

export type PartnerFinancials = {
  totalEarnedPkr: number
  totalWithdrawnPkr: number
  withdrawalPendingPkr: number
  availableBalancePkr: number
  forfeitedBalancePkr: number
}

const PLAN_CACHE_KEY = 'partner:active-plan'
const CONFIG_CACHE_KEY = 'partner:config'
const ANNOUNCEMENTS_CACHE_KEY = 'partner:announcements'

export function invalidatePartnerCache() {
  invalidateCache('partner:')
}

/** Active pricing plan. All prices, discounts and commissions come from the DB. */
export async function getActivePricingPlan(): Promise<ActivePlan | null> {
  const row = await withCache(PLAN_CACHE_KEY, 60, async () =>
    prisma.pricingPlan.findFirst({
      where: { isActive: true },
      orderBy: { createdAt: 'asc' },
    })
  )
  if (!row) return null
  const discount = Math.min(Math.max(0, row.globalDiscountPkr), row.basePricePkr)
  return {
    id: row.id,
    name: row.name,
    basePricePkr: row.basePricePkr,
    globalDiscountPkr: discount,
    globalCommissionPkr: Math.max(0, row.globalCommissionPkr),
    studentPricePkr: row.basePricePkr - discount,
  }
}

export async function getProgramConfig() {
  return withCache(CONFIG_CACHE_KEY, 300, async () => {
    const row = await prisma.programConfig.findUnique({ where: { id: 'default' } })
    return {
      minWithdrawalPkr: row?.minWithdrawalPkr ?? 0,
      inactivityDays: row?.inactivityDays ?? 90,
    }
  })
}

export async function getActiveAnnouncements() {
  return withCache(ANNOUNCEMENTS_CACHE_KEY, 120, async () =>
    prisma.announcement.findMany({
      where: { isActive: true },
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: { id: true, title: true, message: true, createdAt: true },
    })
  )
}

/** Look up an active influencer by referral code. Rejects banned/inactive/banned users. */
export async function findActiveInfluencerByCode(rawCode: string) {
  const code = rawCode.trim().toUpperCase()
  if (!code) return null
  const profile = await prisma.influencerProfile.findUnique({
    where: { referralCode: code },
    include: { user: { select: { id: true, name: true, email: true, isBanned: true } } },
  })
  if (!profile || profile.status !== 'active' || profile.user.isBanned) return null
  return profile
}

export function generateReferralCode(name: string): string {
  const slug = (name || 'PARTNER')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 8) || 'PARTNER'
  return `${slug}${crypto.randomBytes(3).toString('hex').toUpperCase()}`
}

/** Deterministic financial ledger derived from immutable transactions and withdrawals. */
export async function getInfluencerFinancials(influencerId: string): Promise<PartnerFinancials> {
  const [transactions, withdrawals, profile] = await Promise.all([
    prisma.referralTransaction.aggregate({
      where: { influencerId },
      _sum: { commissionEarnedPkr: true },
    }),
    prisma.withdrawalRequest.groupBy({
      by: ['status'],
      where: { influencerId },
      _sum: { amountPkr: true },
    }),
    prisma.influencerProfile.findUnique({
      where: { id: influencerId },
      select: { forfeitedBalancePkr: true },
    }),
  ])

  const totalEarnedPkr = transactions._sum.commissionEarnedPkr ?? 0
  const paid = withdrawals.find((w) => w.status === 'paid')?._sum.amountPkr ?? 0
  const pending = withdrawals.find((w) => w.status === 'pending')?._sum.amountPkr ?? 0
  const forfeitedBalancePkr = profile?.forfeitedBalancePkr ?? 0
  // Rejected withdrawals do not reduce available balance; rejected funds return automatically.
  const availableBalancePkr = Math.max(0, totalEarnedPkr - paid - pending)

  return {
    totalEarnedPkr,
    totalWithdrawnPkr: paid,
    withdrawalPendingPkr: pending,
    availableBalancePkr,
    forfeitedBalancePkr,
  }
}

/** 90-day zero-conversion inactivity rule (configurable via program_config). */
export function isInactiveByConversionRule(profile: {
  lastConversionAt: Date | null
  createdAt: Date
}, inactivityDays: number): boolean {
  const reference = profile.lastConversionAt ?? profile.createdAt
  const elapsedDays = (Date.now() - reference.getTime()) / (1000 * 60 * 60 * 24)
  return elapsedDays > inactivityDays
}
