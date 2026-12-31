'use client'

import { useState } from 'react'
import Link from 'next/link'
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react'

const PLATFORMS = ['YouTube', 'Instagram', 'TikTok', 'Facebook', 'X / Twitter', 'LinkedIn', 'WhatsApp', 'Blog / Website']
const PAYOUT_METHODS = ['Bank Transfer', 'Easypaisa', 'JazzCash', 'Nayapay', 'SadaPay', 'Other']

export function PartnerSignupClient() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    whatsappNumber: '',
    platforms: [] as string[],
    socialHandles: '',
    agreementAccepted: false,
    paymentMethod: '',
    accountTitle: '',
    accountNumberOrId: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)

  function togglePlatform(platform: string) {
    setForm((prev) => ({
      ...prev,
      platforms: prev.platforms.includes(platform)
        ? prev.platforms.filter((p) => p !== platform)
        : [...prev.platforms, platform],
    }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const response = await fetch('/api/earn-with-preptio/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          socialPlatforms: form.platforms,
        }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Failed to submit application')
      setSubmitted(true)
    } catch (err: any) {
      setError(err.message || 'Failed to submit application')
    } finally {
      setSubmitting(false)
    }
  }

  if (submitted) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-emerald-500/30 bg-emerald-950/30 p-8 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-primary-green" />
        <h1 className="mt-5 text-2xl font-bold">Check your email</h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          Your partner application is submitted. We sent a verification link to{' '}
          <strong className="text-white">{form.email}</strong>. Verify your email to enter admin review.
        </p>
        <p className="mt-4 text-sm text-slate-400">
          Your account is under review. Admin will need to authorize your access first.
        </p>
        <Link
          href="/earn-with-preptio/login"
          className="mt-6 inline-flex rounded-xl bg-primary-green px-6 py-3 text-sm font-bold text-[#052e16]"
        >
          Go to Partner Login
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/earn-with-preptio" className="text-sm font-semibold text-primary-green hover:underline">
        ← Back to Earn with Preptio
      </Link>
      <h1 className="mt-5 font-heading text-3xl font-bold md:text-4xl">Join Preptio Earning Program</h1>
      <p className="mt-3 text-sm leading-relaxed text-slate-400">
        Partner accounts require an email address different from your Preptio student account. All
        applications are reviewed and authorized manually by admin.
      </p>

      {error && (
        <div className="mt-6 flex items-start gap-3 rounded-xl border border-red-500/40 bg-red-950/40 p-4 text-sm text-red-200">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-8 space-y-6 rounded-2xl border border-white/10 bg-white/[0.03] p-6 md:p-8">
        <div>
          <h2 className="text-lg font-bold">1. Your account & reach</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="text-slate-300">Username / full name *</span>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0b1120] px-3 py-2.5 text-white outline-none focus:border-primary-green"
              />
            </label>
            <label className="block text-sm">
              <span className="text-slate-300">WhatsApp number *</span>
              <input
                required
                type="tel"
                placeholder="+92 3XX XXXXXXX"
                value={form.whatsappNumber}
                onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0b1120] px-3 py-2.5 text-white outline-none focus:border-primary-green"
              />
            </label>
            <label className="block text-sm">
              <span className="text-slate-300">Partner email *</span>
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0b1120] px-3 py-2.5 text-white outline-none focus:border-primary-green"
              />
            </label>
            <label className="block text-sm">
              <span className="text-slate-300">Password * (min 8 chars)</span>
              <input
                required
                type="password"
                minLength={8}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0b1120] px-3 py-2.5 text-white outline-none focus:border-primary-green"
              />
            </label>
          </div>

          <div className="mt-5">
            <p className="text-sm text-slate-300">Social platforms you promote on *</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {PLATFORMS.map((platform) => (
                <button
                  key={platform}
                  type="button"
                  onClick={() => togglePlatform(platform)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                    form.platforms.includes(platform)
                      ? 'border-primary-green bg-primary-green/15 text-primary-green'
                      : 'border-white/15 text-slate-300 hover:border-white/30'
                  }`}
                >
                  {platform}
                </button>
              ))}
            </div>
          </div>

          <label className="mt-4 block text-sm">
            <span className="text-slate-300">Social handles / profile links</span>
            <textarea
              rows={2}
              placeholder="@yourhandle, youtube.com/@yourchannel"
              value={form.socialHandles}
              onChange={(e) => setForm({ ...form, socialHandles: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0b1120] px-3 py-2.5 text-white outline-none focus:border-primary-green"
            />
          </label>
        </div>

        {/* Standalone agreement gate */}
        <div className="rounded-xl border border-white/10 bg-[#0b1120] p-5">
          <h2 className="text-lg font-bold">2. Partner Agreement</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            You must accept the standalone{' '}
            <Link href="/earn-with-preptio/agreement" target="_blank" className="font-semibold text-primary-green hover:underline">
              Earn with Preptio Partner Agreement
            </Link>{' '}
            before entering your payout details.
          </p>
          <label className="mt-4 flex items-start gap-3 text-sm text-slate-200">
            <input
              type="checkbox"
              checked={form.agreementAccepted}
              onChange={(e) => setForm({ ...form, agreementAccepted: e.target.checked })}
              className="mt-1 h-4 w-4 accent-emerald-400"
            />
            <span>
              I have read and accept the Partner Agreement, including rate uniformity, snapshotting,
              payout rules, separate accounts, promotional conduct and termination/forfeiture terms.
            </span>
          </label>
        </div>

        {form.agreementAccepted && (
          <div>
            <h2 className="text-lg font-bold">3. Payout details</h2>
            <p className="mt-1 text-xs text-slate-400">
              Used for commission withdrawals. Do not enter a student account here.
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block text-sm">
                <span className="text-slate-300">Payment method *</span>
                <select
                  required
                  value={form.paymentMethod}
                  onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0b1120] px-3 py-2.5 text-white outline-none focus:border-primary-green"
                >
                  <option value="">Select method</option>
                  {PAYOUT_METHODS.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </label>
              <label className="block text-sm">
                <span className="text-slate-300">Account title *</span>
                <input
                  required
                  value={form.accountTitle}
                  onChange={(e) => setForm({ ...form, accountTitle: e.target.value })}
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0b1120] px-3 py-2.5 text-white outline-none focus:border-primary-green"
                />
              </label>
              <label className="block text-sm sm:col-span-2">
                <span className="text-slate-300">Account number / IBAN / wallet ID *</span>
                <input
                  required
                  value={form.accountNumberOrId}
                  onChange={(e) => setForm({ ...form, accountNumberOrId: e.target.value })}
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0b1120] px-3 py-2.5 text-white outline-none focus:border-primary-green"
                />
              </label>
            </div>
          </div>
        )}

        {!form.agreementAccepted && (
          <p className="text-xs text-amber-200/90">
            Accept the Partner Agreement above to enable submission.
          </p>
        )}
        <button
          type="submit"
          disabled={submitting || !form.agreementAccepted}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary-green px-6 py-3.5 text-sm font-bold text-[#052e16] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitting ? 'Submitting application…' : 'Submit Partner Application'}
        </button>
      </form>
    </div>
  )
}
