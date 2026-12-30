import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, CheckCircle2, Coins, Share2, ShieldCheck, TrendingUp, Wallet } from 'lucide-react'
import { Navigation } from '@/components/navigation'
import { Footer } from '@/components/footer'
import { getActivePricingPlan, getProgramConfig } from '@/lib/partner-program'

export const metadata: Metadata = {
  title: 'Earn with Preptio | Partner & Creator Referral Program',
  description:
    'Promote Preptio to your students and followers. Earn a fixed cash commission for every verified paid student using your unique referral code.',
}

export default async function EarnWithPreptioPage() {
  const [plan, config] = await Promise.all([
    getActivePricingPlan().catch(() => null),
    getProgramConfig().catch(() => ({ minWithdrawalPkr: 50, inactivityDays: 90 })),
  ])

  const basePrice = plan?.basePricePkr ?? 500
  const discount = plan?.globalDiscountPkr ?? 150
  const studentPrice = plan?.studentPricePkr ?? basePrice - discount
  const commission = plan?.globalCommissionPkr ?? 100
  const minWithdrawal = config.minWithdrawalPkr

  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-100">
      <Navigation />

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-white/10 bg-gradient-to-b from-[#0e1a2e] via-[#0b1120] to-[#0b1120] px-4 py-20 md:py-28">
          <div className="mx-auto max-w-5xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-300">
              <Coins size={14} /> Earn with Preptio
            </span>
            <h1 className="mt-6 font-heading text-4xl font-bold leading-tight md:text-6xl">
              Turn your audience into{' '}
              <span className="text-primary-green">real earnings</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-300 md:text-lg">
              Preptio partners with educational creators, teachers and influencers across Pakistan.
              Share your unique referral code, give your followers an instant discount, and earn a
              fixed cash commission for every verified paid student.
            </p>
            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/earn-with-preptio/signup"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary-green px-8 py-4 text-base font-bold text-[#052e16] transition hover:brightness-110 sm:w-auto"
              >
                Join Preptio Earning Program <ArrowRight size={18} />
              </Link>
              <Link
                href="/earn-with-preptio/login"
                className="inline-flex w-full items-center justify-center rounded-xl border border-white/20 px-8 py-4 text-base font-semibold text-slate-100 transition hover:bg-white/5 sm:w-auto"
              >
                Partner Login
              </Link>
            </div>
            <p className="mt-5 text-xs text-slate-400">
              Separate partner account required · Approval by Preptio admin before your code goes live
            </p>
          </div>
        </section>

        {/* Unit economics */}
        <section className="mx-auto max-w-6xl px-4 py-16 md:py-20">
          <div className="text-center">
            <h2 className="font-heading text-3xl font-bold md:text-4xl">Simple, transparent economics</h2>
            <p className="mx-auto mt-3 max-w-2xl text-slate-400">
              Global uniform rates for every approved partner. No tiered deals, no guesswork.
            </p>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-4">
            {[
              { label: 'Student price', value: `PKR ${basePrice}`, note: 'One-time Lifetime Access' },
              { label: 'Follower discount', value: `PKR ${discount} off`, note: `They pay PKR ${studentPrice}` },
              { label: 'Your commission', value: `PKR ${commission}`, note: 'Per verified paid student' },
              { label: 'Min withdrawal', value: `PKR ${minWithdrawal}`, note: 'Direct to your account' },
            ].map((card) => (
              <div key={card.label} className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
                <p className="text-sm text-slate-400">{card.label}</p>
                <p className="mt-3 text-3xl font-bold text-primary-green">{card.value}</p>
                <p className="mt-2 text-xs text-slate-400">{card.note}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section className="border-y border-white/10 bg-white/[0.02] px-4 py-16 md:py-20">
          <div className="mx-auto max-w-6xl">
            <h2 className="text-center font-heading text-3xl font-bold md:text-4xl">How the program works</h2>
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {[
                {
                  icon: Share2,
                  title: 'Apply & get approved',
                  text: 'Sign up with a separate partner email, verify it, accept the Partner Agreement and add your payout details. Admin authorizes your account and issues your unique referral code.',
                },
                {
                  icon: TrendingUp,
                  title: 'Share & track conversions',
                  text: 'Post your code in your bio, pinned comment or collaborator posts. Your dashboard shows every referred student by name and join date, plus your real-time balance.',
                },
                {
                  icon: Wallet,
                  title: 'Withdraw your earnings',
                  text: `Once your Available Balance reaches PKR ${minWithdrawal}, request a payout. Admin verifies and marks it Paid; rejected requests automatically return to your balance.`,
                },
              ].map(({ icon: Icon, title, text }) => (
                <div key={title} className="rounded-2xl border border-white/10 bg-[#101a2e] p-7">
                  <div className="mb-4 inline-flex rounded-xl bg-primary-green/10 p-3 text-primary-green">
                    <Icon size={22} />
                  </div>
                  <h3 className="text-xl font-bold">{title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-slate-300">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Rules & CTA */}
        <section className="mx-auto max-w-6xl px-4 py-16 md:py-20">
          <div className="grid gap-8 md:grid-cols-2 md:items-center">
            <div>
              <h2 className="font-heading text-3xl font-bold">Built to be fair for everyone</h2>
              <ul className="mt-6 space-y-4">
                {[
                  'Uniform discount and commission rates for all approved influencers.',
                  'Rates are locked at checkout: past verified conversions never change.',
                  'Commission is credited only after admin verifies the student payment.',
                  'Partner accounts are completely separate from the student portal.',
                  'No spam, misleading claims about Preptio or ICAP, self-referrals, or paid brand-name ads without written approval.',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm text-slate-300">
                    <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-primary-green" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <Link
                href="/earn-with-preptio/agreement"
                className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary-green hover:underline"
              >
                <ShieldCheck size={16} /> Read the full Partner Agreement
              </Link>
            </div>
            <div className="rounded-2xl border border-primary-green/30 bg-gradient-to-br from-emerald-950/60 to-[#101a2e] p-8">
              <h3 className="text-2xl font-bold">Ready to start earning?</h3>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                Applications are reviewed manually by our team. Once authorized, your unique code
                and partner dashboard become active immediately.
              </p>
              <Link
                href="/earn-with-preptio/signup"
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary-green px-6 py-4 font-bold text-[#052e16] transition hover:brightness-110"
              >
                Join Preptio Earning Program <ArrowRight size={18} />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
