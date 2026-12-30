import { prisma } from '@/lib/prisma'
import { withCache } from '@/lib/cache'
import { isPaywallEnforced } from '@/lib/paywall-flag'
import { DEFAULT_ONETIME_PRICE_PKR } from '@/lib/copy'

const TTL = 300 // 5 min — prices rarely change
const KEY = 'public:pricing'

export type PublicPricing = {
  onetimePkr: number
  paywallEnabled: boolean
}

/**
 * Single source for public pricing. Shared by /api/public/pricing and SSR pages
 * so crawlers and users see the exact same price in the initial HTML (no flash
 * of a stale hardcoded value while a client fetch resolves).
 */
export async function getPublicPricing(): Promise<PublicPricing> {
  let onetimePkr = DEFAULT_ONETIME_PRICE_PKR
  try {
    const rows = await withCache(KEY, TTL, async () =>
      prisma.settings.findMany({
        where: { key: { in: ['onetime_price_pkr', 'monthly_price_pkr', 'yearly_price_pkr'] } },
      })
    )

    const map = new Map(rows.map((r) => [r.key, r.value]))
    const parse = (raw?: string) => {
      const n = Number(raw)
      return raw !== undefined && Number.isFinite(n) && n >= 0 ? n : undefined
    }
    onetimePkr =
      parse(map.get('onetime_price_pkr')) ??
      parse(map.get('yearly_price_pkr')) ??
      parse(map.get('monthly_price_pkr')) ??
      DEFAULT_ONETIME_PRICE_PKR
  } catch {
    // Fallback to the legal price if settings table is unavailable
    onetimePkr = DEFAULT_ONETIME_PRICE_PKR
  }

  return {
    onetimePkr,
    paywallEnabled: await isPaywallEnforced(),
  }
}
