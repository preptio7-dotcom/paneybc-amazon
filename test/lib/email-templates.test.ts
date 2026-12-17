import { describe, it, expect } from 'vitest'
import {
  buildSubscriptionApprovedUserEmailBody,
  buildSubscriptionRequestAdminEmailBody,
} from '@/lib/email-templates'

describe('subscription email templates', () => {
  it('approval email includes a dashboard CTA', () => {
    const html = buildSubscriptionApprovedUserEmailBody({
      userName: 'Ali',
      amountPkr: 500,
      dashboardUrl: 'https://preptio.com/dashboard',
    })

    expect(html).toContain('Ali')
    expect(html).toContain('PKR 500')
    expect(html).toContain('Go to Dashboard')
    expect(html).toContain('https://preptio.com/dashboard')
  })

  it('admin request email includes the paid-to account and admin CTA', () => {
    const html = buildSubscriptionRequestAdminEmailBody({
      userName: 'Ali',
      userEmail: 'ali@example.com',
      amountPkr: 500,
      paymentMethod: 'Easypaisa',
      paymentAccount: 'Preptio · 03001234567',
      paymentDetails: 'TXN-123',
      requestId: 'req-1',
      adminUrl: 'https://preptio.com/admin/subscriptions',
    })

    expect(html).toContain('Preptio · 03001234567')
    expect(html).toContain('TXN-123')
    expect(html).toContain('Review in Admin')
  })

  it('escapes user-provided values', () => {
    const html = buildSubscriptionApprovedUserEmailBody({
      userName: '<script>alert(1)</script>',
      dashboardUrl: 'https://preptio.com/dashboard',
    })

    expect(html).not.toContain('<script>alert(1)</script>')
    expect(html).toContain('&lt;script&gt;')
  })
})
