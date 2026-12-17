import { describe, it, expect } from 'vitest'
import { effectiveAccess } from '@/lib/access'

describe('effectiveAccess', () => {
  const now = new Date('2026-06-01T00:00:00Z')

  it('locked => readonly', () => {
    expect(effectiveAccess({ status: 'locked', paidUntil: null, grandfatheredUntil: null }, now)).toBe('readonly')
    expect(effectiveAccess({ status: 'locked', paidUntil: new Date('2099-01-01'), grandfatheredUntil: null }, now)).toBe('readonly')
  })

  it('paid_until in future => full', () => {
    expect(effectiveAccess({ status: 'pending_payment', paidUntil: new Date('2026-07-01'), grandfatheredUntil: null }, now)).toBe('full')
  })

  it('grandfathered status no longer grants access', () => {
    expect(effectiveAccess({ status: 'grandfathered', paidUntil: null, grandfatheredUntil: new Date('2027-06-01') }, now)).toBe('blocked')
    expect(effectiveAccess({ status: 'grandfathered', paidUntil: null, grandfatheredUntil: new Date('2027-06-01'), hasHistory: true }, now)).toBe('readonly')
  })

  it('hasHistory but no access => readonly', () => {
    expect(effectiveAccess({ status: 'pending_payment', paidUntil: null, grandfatheredUntil: null, hasHistory: true }, now)).toBe('readonly')
  })

  it('otherwise => blocked', () => {
    expect(effectiveAccess({ status: 'pending_payment', paidUntil: null, grandfatheredUntil: null, hasHistory: false }, now)).toBe('blocked')
  })

  it('no row => blocked', () => {
    expect(effectiveAccess(null, now)).toBe('blocked')
  })
})
