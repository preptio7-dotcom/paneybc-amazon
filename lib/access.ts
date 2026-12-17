export type EffectiveAccess = 'full' | 'readonly' | 'blocked'

export type AccessRowLike = {
  status: 'grandfathered' | 'active' | 'locked' | 'pending_payment'
  paidUntil: Date | string | null
  /** Kept for historical data; no longer grants access. */
  grandfatheredUntil?: Date | string | null
}

export type AccessContext = AccessRowLike & {
  // true if user has any past results or payment history
  hasHistory?: boolean
}

function toDate(v: Date | string | null): Date | null {
  if (!v) return null
  const d = v instanceof Date ? v : new Date(v)
  return Number.isNaN(d.getTime()) ? null : d
}

/**
 * Payment-based access for every user.
 *
 * The grandfathering window is intentionally no longer honoured: existing
 * users keep all of their data, but need an active payment to use the app.
 * `grandfatheredUntil` stays in the database for audit/history only.
 */
export function effectiveAccess(row: AccessContext | null, now: Date = new Date()): EffectiveAccess {
  const n = now.getTime()

  const status = row?.status ?? 'pending_payment'
  const paidUntil = row ? toDate(row.paidUntil) : null

  // 1. Manual admin lock always wins → read-only.
  if (status === 'locked') {
    return 'readonly'
  }

  // 2. An active payment → full access.
  if (paidUntil && paidUntil.getTime() > n) {
    return 'full'
  }

  // 3. Past results or payments but no current access → read-only (data kept).
  if (row?.hasHistory) {
    return 'readonly'
  }

  // 4. No access, no history → blocked.
  return 'blocked'
}
