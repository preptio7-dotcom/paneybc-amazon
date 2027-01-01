'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  AlertCircle,
  Check,
  Copy,
  Loader2,
  LogOut,
  Megaphone,
  Wallet,
} from 'lucide-react'

type Financials = {
  totalEarnedPkr: number
  totalWithdrawnPkr: number
  withdrawalPendingPkr: number
  availableBalancePkr: number
  forfeitedBalancePkr: number
}

type Referral = {
  id: string
  studentName: string
  studentJoinedAt: string
  convertedAt: string
  planName: string
  discountAppliedPkr: number
  commissionEarnedPkr: number
}

type Withdrawal = {
  id: string
  amountPkr: number
  paymentMethodSnapshot: string
  accountSnapshot: string
  status: 'pending' | 'paid' | 'rejected'
  rejectionReason: string | null
  createdAt: string
  processedAt: string | null
}

type PayoutDetails = {
  paymentMethod: string
  accountTitle: string
  accountNumberOrId: string
  lastUpdatedAt: string | null
  nextEditAt: string | null
  canEdit: boolean
  cooldownHours: number
}

const PAYOUT_METHODS = ['Bank Transfer', 'Easypaisa', 'JazzCash', 'Nayapay', 'SadaPay', 'Other']

type DashboardData = {
  profile: {
    referralCode: string | null
    whatsappNumber: string
    socialPlatforms: string[]
    paymentMethod: string
    accountTitle: string
    accountNumberOrId: string
    status: string
  }
  payoutDetails: PayoutDetails
  financials: Financials
  announcements: Array<{ id: string; title: string; message: string }>
  config: { minWithdrawalPkr: number; inactivityDays: number }
  referrals: Referral[]
  withdrawals: Withdrawal[]
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString('en-PK', { year: 'numeric', month: 'short', day: 'numeric' })
}

export function PartnerDashboardClient() {
  const router = useRouter()
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [amount, setAmount] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [editingPayout, setEditingPayout] = useState(false)
  const [savingPayout, setSavingPayout] = useState(false)
  const [payoutError, setPayoutError] = useState('')
  const [payoutForm, setPayoutForm] = useState({
    paymentMethod: '',
    accountTitle: '',
    accountNumberOrId: '',
  })

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/earn-with-preptio/dashboard')
      if (res.status === 401) {
        router.replace('/earn-with-preptio/login')
        return
      }
      if (res.status === 403) {
        router.replace('/earn-with-preptio/pending')
        return
      }
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        if (body.error?.toLowerCase().includes('unauthorized')) {
          router.replace('/earn-with-preptio/pending')
          return
        }
        throw new Error(body.error || 'Failed to load dashboard')
      }
      const payload = await res.json()
      if (payload?.profile?.status && payload.profile.status !== 'active') {
        router.replace('/earn-with-preptio/pending')
        return
      }
      setData(payload)
    } catch (err: any) {
      setError(err.message || 'Failed to load dashboard')
    } finally {
      setLoading(false)
    }
  }, [router])

  useEffect(() => {
    load()
  }, [load])

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => null)
    router.replace('/earn-with-preptio/login')
  }

  async function copyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setNotice({ type: 'error', text: 'Unable to copy automatically. Please select the code manually.' })
    }
  }

  async function requestWithdrawal(e: React.FormEvent) {
    e.preventDefault()
    if (!data) return
    setNotice(null)
    setSubmitting(true)
    try {
      const res = await fetch('/api/earn-with-preptio/withdrawals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amountPkr: Number(amount) }),
      })
      const body = await res.json()
      if (!res.ok) throw new Error(body.error || 'Withdrawal request failed')
      setAmount('')
      setNotice({ type: 'success', text: 'Withdrawal request submitted. Admin will review and process your payout.' })
      await load()
    } catch (err: any) {
      setNotice({ type: 'error', text: err.message || 'Withdrawal request failed' })
    } finally {
      setSubmitting(false)
    }
  }

  function startEditingPayout(details: PayoutDetails) {
    setPayoutError('')
    setPayoutForm({
      paymentMethod: details.paymentMethod,
      accountTitle: details.accountTitle,
      accountNumberOrId: details.accountNumberOrId,
    })
    setEditingPayout(true)
  }

  async function savePayoutDetails(e: React.FormEvent) {
    e.preventDefault()
    setPayoutError('')
    setSavingPayout(true)
    try {
      const res = await fetch('/api/earn-with-preptio/payout-details', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payoutForm),
      })
      const body = await res.json()
      if (!res.ok) throw new Error(body.error || 'Failed to update payout details')
      setEditingPayout(false)
      setNotice({ type: 'success', text: 'Payout details updated. You can edit them again after 24 hours.' })
      await load()
    } catch (err: any) {
      setPayoutError(err.message || 'Failed to update payout details')
    } finally {
      setSavingPayout(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-primary-green" />
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-lg rounded-xl border border-red-500/30 bg-red-950/30 p-6 text-center text-sm text-red-200">
        {error || 'Unable to load dashboard'}
        <div className="mt-4">
          <button onClick={load} className="font-semibold text-primary-green hover:underline">Retry</button>
        </div>
      </div>
    )
  }

  const { financials, profile, payoutDetails, config, referrals, withdrawals, announcements } = data

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary-green">Earn with Preptio</p>
          <h1 className="mt-1 font-heading text-3xl font-bold">Partner Dashboard</h1>
          <p className="mt-1 text-sm text-slate-400">
            Track referrals, commissions and payouts in one place.
          </p>
        </div>
        <button
          onClick={handleLogout}
          className="inline-flex items-center gap-2 self-start rounded-lg border border-white/15 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-white/5"
        >
          <LogOut size={14} /> Sign out
        </button>
      </div>

      {/* Announcements banner */}
      {announcements.length > 0 && (
        <div className="space-y-2">
          {announcements.map((a) => (
            <div key={a.id} className="flex items-start gap-3 rounded-xl border border-emerald-400/25 bg-emerald-950/40 p-4">
              <Megaphone className="mt-0.5 h-5 w-5 shrink-0 text-primary-green" />
              <div>
                <p className="text-sm font-bold text-emerald-100">{a.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-emerald-200/80">{a.message}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Referral code + financials */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-primary-green/30 bg-gradient-to-br from-emerald-950/60 to-[#101a2e] p-6">
          <p className="text-sm font-semibold text-slate-300">Your unique referral code</p>
          {profile.referralCode ? (
            <>
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-white/15 bg-[#0b1120] p-3">
                <code className="flex-1 text-xl font-bold tracking-wider text-primary-green">
                  {profile.referralCode}
                </code>
                <button
                  onClick={() => copyCode(profile.referralCode!)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary-green px-3 py-2 text-xs font-bold text-[#052e16]"
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <p className="mt-3 text-xs text-slate-400">
                Share in your bio or pinned comment. Followers get an instant discount at checkout.
              </p>
            </>
          ) : (
            <div className="mt-4 rounded-xl border border-amber-400/30 bg-amber-950/30 p-4 text-xs text-amber-100">
              Your referral code is currently inactive. Contact Preptio support for reactivation.
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 lg:col-span-2">
          <p className="text-sm font-semibold text-slate-300">Financial summary</p>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { label: 'Total Earned', value: financials.totalEarnedPkr },
              { label: 'Total Withdrawn', value: financials.totalWithdrawnPkr },
              { label: 'Withdrawal Pending', value: financials.withdrawalPendingPkr },
              { label: 'Available Balance', value: financials.availableBalancePkr, highlight: true },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-white/10 bg-[#0b1120] p-4">
                <p className="text-[11px] text-slate-400">{item.label}</p>
                <p className={`mt-2 text-xl font-bold ${item.highlight ? 'text-primary-green' : 'text-white'}`}>
                  PKR {item.value.toLocaleString()}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[11px] text-slate-500">
            Rejected withdrawal requests automatically return to your Available Balance.
          </p>
        </div>
      </div>

      {notice && (
        <div
          className={`flex items-start gap-2 rounded-xl border p-4 text-sm ${
            notice.type === 'success'
              ? 'border-emerald-400/30 bg-emerald-950/30 text-emerald-100'
              : 'border-red-500/40 bg-red-950/30 text-red-200'
          }`}
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{notice.text}</span>
        </div>
      )}

      {/* Payout details (from signup, editable at most once every 24 hours) */}
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Wallet className="h-5 w-5 text-primary-green" />
            <h2 className="text-lg font-bold">Payout details</h2>
          </div>
          {!editingPayout && (
            <button
              type="button"
              disabled={!payoutDetails.canEdit}
              onClick={() => startEditingPayout(payoutDetails)}
              title={payoutDetails.canEdit ? 'Edit payout details' : 'Editable once every 24 hours'}
              className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Edit details
            </button>
          )}
        </div>
        <p className="mt-1 text-xs text-slate-400">
          These are the payout details you provided at signup. For your security, they can be edited once every 24 hours.
        </p>

        {editingPayout ? (
          <form onSubmit={savePayoutDetails} className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="text-slate-300">Payment method *</span>
              <select
                required
                value={payoutForm.paymentMethod}
                onChange={(e) => setPayoutForm({ ...payoutForm, paymentMethod: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0b1120] px-3 py-2.5 text-white outline-none focus:border-primary-green"
              >
                {PAYOUT_METHODS.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              <span className="text-slate-300">Account title *</span>
              <input
                required
                maxLength={120}
                value={payoutForm.accountTitle}
                onChange={(e) => setPayoutForm({ ...payoutForm, accountTitle: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0b1120] px-3 py-2.5 text-white outline-none focus:border-primary-green"
              />
            </label>
            <label className="block text-sm sm:col-span-2">
              <span className="text-slate-300">Account number / IBAN / wallet ID *</span>
              <input
                required
                maxLength={120}
                value={payoutForm.accountNumberOrId}
                onChange={(e) => setPayoutForm({ ...payoutForm, accountNumberOrId: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0b1120] px-3 py-2.5 text-white outline-none focus:border-primary-green"
              />
            </label>
            {payoutError && (
              <p className="text-xs font-medium text-red-300 sm:col-span-2">{payoutError}</p>
            )}
            <div className="flex flex-wrap gap-2 sm:col-span-2">
              <button
                type="submit"
                disabled={savingPayout}
                className="rounded-xl bg-primary-green px-5 py-2.5 text-sm font-bold text-[#052e16] disabled:opacity-50"
              >
                {savingPayout ? 'Saving...' : 'Save payout details'}
              </button>
              <button
                type="button"
                onClick={() => { setEditingPayout(false); setPayoutError('') }}
                className="rounded-xl border border-white/15 px-5 py-2.5 text-sm font-semibold text-slate-300 hover:bg-white/5"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {[
              { label: 'Payment method', value: payoutDetails.paymentMethod || '-' },
              { label: 'Account title', value: payoutDetails.accountTitle || '-' },
              { label: 'Account number / IBAN / wallet ID', value: payoutDetails.accountNumberOrId || '-' },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-white/10 bg-[#0b1120] p-4">
                <p className="text-[11px] text-slate-400">{item.label}</p>
                <p className="mt-1 break-words text-sm font-semibold text-white">{item.value}</p>
              </div>
            ))}
          </div>
        )}

        {!payoutDetails.canEdit && payoutDetails.nextEditAt && (
          <p className="mt-3 text-xs text-amber-200">
            Next edit available on {new Date(payoutDetails.nextEditAt).toLocaleString('en-PK')} (24-hour cooldown).
          </p>
        )}
      </div>

      {/* Withdrawal request */}
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
        <div className="flex items-center gap-2">
          <Wallet className="h-5 w-5 text-primary-green" />
          <h2 className="text-lg font-bold">Request a withdrawal</h2>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Minimum PKR {config.minWithdrawalPkr} · Maximum PKR {financials.availableBalancePkr.toLocaleString()} ·
          Payout to {profile.paymentMethod} ({profile.accountTitle})
        </p>
        <form onSubmit={requestWithdrawal} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="block flex-1 text-sm">
            <span className="text-slate-300">Amount (PKR)</span>
            <input
              type="number"
              min={config.minWithdrawalPkr}
              max={financials.availableBalancePkr}
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0b1120] px-3 py-2.5 text-white outline-none focus:border-primary-green"
            />
          </label>
          <button
            type="submit"
            disabled={submitting || financials.availableBalancePkr < config.minWithdrawalPkr}
            className="rounded-xl bg-primary-green px-6 py-2.5 text-sm font-bold text-[#052e16] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {submitting ? 'Submitting…' : 'Submit Request'}
          </button>
        </form>
      </div>

      {/* Referral activity */}
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
        <h2 className="text-lg font-bold">Referral activity</h2>
        <p className="mt-1 text-xs text-slate-400">Verified paid students referred with your code</p>
        {referrals.length === 0 ? (
          <p className="mt-6 text-center text-sm text-slate-400">No verified conversions yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 text-xs uppercase text-slate-400">
                <tr>
                  <th className="py-3 pr-4">Student</th>
                  <th className="py-3 pr-4">Join date</th>
                  <th className="py-3 pr-4">Plan</th>
                  <th className="py-3 pr-4">Discount</th>
                  <th className="py-3">Commission</th>
                </tr>
              </thead>
              <tbody>
                {referrals.map((r) => (
                  <tr key={r.id} className="border-b border-white/5 last:border-0">
                    <td className="py-3 pr-4 font-medium">{r.studentName}</td>
                    <td className="py-3 pr-4 text-slate-300">{formatDate(r.studentJoinedAt)}</td>
                    <td className="py-3 pr-4 text-slate-300">{r.planName}</td>
                    <td className="py-3 pr-4 text-slate-300">PKR {r.discountAppliedPkr}</td>
                    <td className="py-3 font-semibold text-primary-green">PKR {r.commissionEarnedPkr}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Withdrawal history */}
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
        <h2 className="text-lg font-bold">Withdrawal history</h2>
        {withdrawals.length === 0 ? (
          <p className="mt-6 text-center text-sm text-slate-400">No withdrawal requests yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 text-xs uppercase text-slate-400">
                <tr>
                  <th className="py-3 pr-4">Date</th>
                  <th className="py-3 pr-4">Amount</th>
                  <th className="py-3 pr-4">Method</th>
                  <th className="py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {withdrawals.map((w) => (
                  <tr key={w.id} className="border-b border-white/5 last:border-0">
                    <td className="py-3 pr-4 text-slate-300">{formatDate(w.createdAt)}</td>
                    <td className="py-3 pr-4 font-semibold">PKR {w.amountPkr.toLocaleString()}</td>
                    <td className="py-3 pr-4 text-slate-300">{w.paymentMethodSnapshot}</td>
                    <td className="py-3">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          w.status === 'paid'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : w.status === 'pending'
                              ? 'bg-amber-500/15 text-amber-300'
                              : 'bg-red-500/15 text-red-300'
                        }`}
                      >
                        {w.status === 'pending' ? 'Pending' : w.status === 'paid' ? 'Paid' : 'Rejected'}
                      </span>
                      {w.rejectionReason && (
                        <p className="mt-1 text-[11px] text-slate-400">{w.rejectionReason}</p>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="text-center text-xs text-slate-500">
        <Link href="/earn-with-preptio/agreement" className="hover:text-primary-green hover:underline">
          Partner Agreement
        </Link>{' '}
        · <Link href="/" className="hover:text-primary-green hover:underline">Back to main site</Link>
      </p>
    </div>
  )
}
