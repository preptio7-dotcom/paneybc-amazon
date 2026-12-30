import type { Metadata } from 'next'
import Link from 'next/link'
import { Navigation } from '@/components/navigation'
import { Footer } from '@/components/footer'

export const metadata: Metadata = {
  title: 'Earn with Preptio — Partner Agreement',
  description: 'Standalone legal terms governing the Earn with Preptio creator and referral program.',
}

const CLAUSES = [
  {
    heading: '1. Independent Partner Relationship',
    body: 'The Influencer is an independent contractor and not an employee, agent, franchisee or legal representative of Preptio. Nothing in this Agreement creates a partnership, joint venture or employment relationship. The Influencer has no authority to bind Preptio or make representations on its behalf beyond approved promotional materials.',
  },
  {
    heading: '2. Commissions, Discounts & Rate Uniformity',
    body: 'Each approved Influencer receives a unique referral code. Followers who use an active code receive the globally configured instant discount at checkout, and the Influencer earns the globally configured fixed cash commission for each verified, paid student. Discount and commission rates are uniform across the partner program; no individual or special rates are offered. Preptio may update global rates prospectively with notice through the partner dashboard and, where appropriate, email broadcast.',
  },
  {
    heading: '3. Rate Snapshotting & Future Products',
    body: 'Commission and discount rates are snapshotted at checkout for each referred student. A change in global rates does not alter past verified conversions; new rates apply only to future signups. Preptio may introduce additional plans or products (for example, PRC Lifetime and future CAF Lifetime plans) with their own base prices, global discounts and global commissions. Price increases may result in a proportional update to commissions for new signups, with partner notification via dashboard announcement and optional email.',
  },
  {
    heading: '4. Payouts, Thresholds & Rejections',
    body: 'Commission is credited only after Preptio admin verifies the student’s manual payment proof and approves Lifetime Access. Payouts are made only when the Available Balance meets or exceeds the minimum withdrawal threshold configured in ProgramConfig (default PKR 50). Available Balance equals Total Earned minus Total Withdrawn minus pending withdrawal requests. Preptio admin may reject a withdrawal request; rejected funds are automatically returned to the Influencer’s Available Balance. Preptio may request updated payout details and may withhold payouts where verification or fraud concerns exist.',
  },
  {
    heading: '5. Separate Accounts & No Student Portal Access',
    body: 'A partner account must use an email address distinct from any Preptio student account. The INFLUENCER role is strictly separated from STUDENT and ADMIN roles. Influencer accounts are blocked from the paid student portal and are redirected to the partner dashboard. Account sharing, selling or circumvention of role restrictions is prohibited and may result in immediate termination.',
  },
  {
    heading: '6. Promotional Conduct & Inactivity',
    body: 'The program is performance-based (CPA). Posting frequency is open and not restricted by a fixed schedule. Collaborator tagging and placing the referral code in the bio or a pinned comment is encouraged. Preptio reserves the right to deactivate a referral code after ninety (90) consecutive days with zero verified conversions, as configured in ProgramConfig. Partners may request reactivation subject to admin review.',
  },
  {
    heading: '7. Prohibited Activities',
    body: 'Partners must not: (a) engage in spam, unsolicited bulk messaging or deceptive promotions; (b) make misleading claims about Preptio, its pricing, its content, or about ICAP, exam results or guarantees; (c) submit self-referrals or create fake student accounts; (d) run paid advertisements using Preptio brand names or trademarks without prior written approval; (e) share, rent or sell partner or student accounts; or (f) manipulate referral records, payment proofs or analytics.',
  },
  {
    heading: '8. Termination, Ban & Forfeiture',
    body: 'Preptio may suspend or ban an Influencer for violation of this Agreement, fraud, abuse or conduct harmful to Preptio or its students. Upon ban, the referral code is disabled immediately and all pending and available commission balances are forfeited. Preptio retains historical referral and payout records for accounting, audit and legal purposes. Rejection of a withdrawal request returns those funds to the Available Balance and is not a ban unless separately stated.',
  },
  {
    heading: '9. Scope & Severability',
    body: 'This Agreement governs participation in the Earn with Preptio program and is separate from the Preptio Terms of Service and Privacy Policy that apply to student accounts. If any provision is held unenforceable, the remaining provisions continue in full force. Preptio may update this Agreement prospectively; continued participation after an update constitutes acceptance of the revised terms.',
  },
]

export default function PartnerAgreementPage() {
  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-100">
      <Navigation />
      <main className="mx-auto max-w-3xl px-4 py-14">
        <Link href="/earn-with-preptio" className="text-sm font-semibold text-primary-green hover:underline">
          ← Back to Earn with Preptio
        </Link>
        <h1 className="mt-6 font-heading text-3xl font-bold md:text-4xl">
          Earn with Preptio: Partner Agreement
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-400">
          Standalone legal terms for approved educational influencers and content creators participating
          in the Earn with Preptio referral and creator partnership program.
        </p>

        <div className="mt-10 space-y-8 rounded-2xl border border-white/10 bg-white/[0.03] p-6 md:p-9">
          {CLAUSES.map((clause) => (
            <section key={clause.heading}>
              <h2 className="text-lg font-bold text-white">{clause.heading}</h2>
              <p className="mt-2 text-sm leading-7 text-slate-300">{clause.body}</p>
            </section>
          ))}

          <section className="border-t border-white/10 pt-8">
            <h2 className="text-lg font-bold text-white">Partner Acceptance & Signature</h2>
            <p className="mt-2 text-sm leading-7 text-slate-300">
              By checking the acceptance box in the partner application and submitting the form, I
              confirm that I have read, understood and agree to be bound by this Partner Agreement.
              I confirm that my partner account uses an email distinct from any student account and
              that all promotional activity will comply with the conduct and prohibited-activities
              clauses above.
            </p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-white/10 bg-[#0b1120] p-4">
                <p className="text-xs text-slate-400">Full name / username</p>
                <p className="mt-1 text-sm font-semibold">Recorded electronically at signup</p>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#0b1120] p-4">
                <p className="text-xs text-slate-400">Timestamp of acceptance</p>
                <p className="mt-1 text-sm font-semibold">Logged in partner profile</p>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#0b1120] p-4">
                <p className="text-xs text-slate-400">Primary social handle</p>
                <p className="mt-1 text-sm font-semibold">Provided at signup</p>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#0b1120] p-4">
                <p className="text-xs text-slate-400">WhatsApp number</p>
                <p className="mt-1 text-sm font-semibold">Provided at signup</p>
              </div>
            </div>
          </section>
        </div>

        <div className="mt-8 text-center">
          <Link
            href="/earn-with-preptio/signup"
            className="inline-flex rounded-xl bg-primary-green px-8 py-3.5 text-sm font-bold text-[#052e16] hover:brightness-110"
          >
            Accept & Apply
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  )
}
