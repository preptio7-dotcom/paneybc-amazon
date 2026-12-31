'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { AdminHeader } from '@/components/admin-header'
import { useToast } from '@/hooks/use-toast'
import { Loader2 } from 'lucide-react'

type Referral = {
  id: string
  studentName: string
  studentEmail: string
  studentJoinedAt: string
  convertedAt: string
  influencerName: string
  influencerEmail: string
  referralCode: string | null
  planName: string
  discountAppliedPkr: number
  commissionEarnedPkr: number
}

type LedgerRow = {
  influencerId: string
  name: string
  email: string
  status: string
  referralCode: string | null
  totalEarnedPkr: number
  paidPkr: number
  duePendingPkr: number
  availableBalancePkr: number
  forfeitedPkr: number
}

type Withdrawal = {
  id: string
  influencerId: string
  influencerName: string
  influencerEmail: string
  influencerIsBanned: boolean
  amountPkr: number
  paymentMethodSnapshot: string
  accountSnapshot: string
  status: 'pending' | 'paid' | 'rejected'
  rejectionReason: string | null
  createdAt: string
  processedAt: string | null
}

type PayoutsData = {
  summary: {
    totalEarnedPkr: number
    totalPaidPkr: number
    totalDuePendingPkr: number
    totalForfeitedPkr: number
    totalConversions: number
    pendingWithdrawalCount: number
  }
  referrals: Referral[]
  ledger: LedgerRow[]
  payoutQueue: Withdrawal[]
}

function fmtDate(value: string) {
  return new Date(value).toLocaleDateString('en-PK', { year: 'numeric', month: 'short', day: 'numeric' })
}

export function AdminReferralsPayoutsClient() {
  const { toast } = useToast()
  const toastRef = useRef(toast)
  toastRef.current = toast
  const [data, setData] = useState<PayoutsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [rejectReason, setRejectReason] = useState<Record<string, string>>({})
  const [tab, setTab] = useState<'queue' | 'referrals' | 'ledger'>('queue')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/referrals-payouts')
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body.error || 'Failed to load payouts')
      setData(body)
    } catch (err: any) {
      toastRef.current({ title: 'Error', description: err.message, variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function process(id: string, action: 'mark_paid' | 'reject') {
    setBusyId(id)
    try {
      const res = await fetch(`/api/admin/referrals-payouts/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, reason: action === 'reject' ? rejectReason[id] : undefined }),
      })
      const body = await res.json()
      if (!res.ok) throw new Error(body.error || 'Action failed')
      toastRef.current({
        title: action === 'mark_paid' ? 'Marked as paid' : 'Rejected',
        description: action === 'reject' ? 'Funds returned to Available Balance.' : 'Partner notified.',
      })
      await load()
    } catch (err: any) {
      toastRef.current({ title: 'Error', description: err.message, variant: 'destructive' })
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-100">
      <AdminHeader />
      <main className="mx-auto max-w-7xl space-y-8 px-4 pb-10 pt-[72px] lg:pt-[84px]">
        <div>
          <h1 className="font-heading text-2xl font-bold md:text-3xl">Referrals & Payouts</h1>
          <p className="mt-1 text-sm text-slate-400">
            Student-to-influencer conversions, commission ledger and manual payout approvals.
          </p>
        </div>

        {loading || !data ? (
          <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-primary-green" /></div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
              {[
                ['Total Earned', data.summary.totalEarnedPkr],
                ['Paid', data.summary.totalPaidPkr],
                ['Due / Pending', data.summary.totalDuePendingPkr],
                ['Forfeited', data.summary.totalForfeitedPkr],
                ['Conversions', data.summary.totalConversions],
                ['Payout Requests', data.summary.pendingWithdrawalCount],
              ].map(([label, value]) => (
                <div key={String(label)} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                  <p className="text-[11px] text-slate-400">{label}</p>
                  <p className="mt-2 text-xl font-bold text-primary-green">
                    {label === 'Conversions' || label === 'Payout Requests' ? value : `PKR ${Number(value).toLocaleString()}`}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                ['queue', `Payout Queue (${data.payoutQueue.filter((w) => w.status === 'pending').length})`],
                ['referrals', `Referral Analytics (${data.referrals.length})`],
                ['ledger', `Influencer Ledger (${data.ledger.length})`],
              ].map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setTab(key as typeof tab)}
                  className={`rounded-lg px-4 py-2 text-xs font-semibold ${
                    tab === key
                      ? 'bg-primary-green text-[#052e16]'
                      : 'border border-white/15 text-slate-300 hover:bg-white/5'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {tab === 'queue' && (
              <section className="space-y-3">
                {data.payoutQueue.length === 0 ? (
                  <p className="rounded-xl border border-white/10 bg-white/[0.03] p-10 text-center text-sm text-slate-400">
                    No withdrawal requests yet.
                  </p>
                ) : (
                  data.payoutQueue.map((w) => (
                    <div key={w.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold">{w.influencerName}</span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                w.status === 'pending'
                                  ? 'bg-amber-500/15 text-amber-300'
                                  : w.status === 'paid'
                                    ? 'bg-emerald-500/15 text-emerald-300'
                                    : 'bg-red-500/15 text-red-300'
                              }`}
                            >
                              {w.status}
                            </span>
                            {w.influencerIsBanned && (
                              <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-[11px] text-red-300">Banned</span>
                            )}
                          </div>
                          <p className="mt-1 text-xs text-slate-400">
                            {w.influencerEmail} · Requested {fmtDate(w.createdAt)}
                          </p>
                          <p className="mt-1 text-xs text-slate-300">
                            <strong className="text-white">PKR {w.amountPkr.toLocaleString()}</strong> to{' '}
                            {w.paymentMethodSnapshot} · {w.accountSnapshot}
                          </p>
                          {w.rejectionReason && (
                            <p className="mt-1 text-xs text-red-300">Reason: {w.rejectionReason}</p>
                          )}
                        </div>
                        {w.status === 'pending' && (
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              placeholder="Reject reason (optional)"
                              value={rejectReason[w.id] ?? ''}
                              onChange={(e) => setRejectReason({ ...rejectReason, [w.id]: e.target.value })}
                              className="w-52 rounded-lg border border-white/15 bg-[#0b1120] px-3 py-2 text-xs text-white"
                            />
                            <button
                              disabled={busyId === w.id}
                              onClick={() => process(w.id, 'mark_paid')}
                              className="rounded-lg bg-primary-green px-4 py-2 text-xs font-bold text-[#052e16] disabled:opacity-50"
                            >
                              Mark as Paid
                            </button>
                            <button
                              disabled={busyId === w.id}
                              onClick={() => process(w.id, 'reject')}
                              className="rounded-lg border border-red-500/40 px-4 py-2 text-xs font-semibold text-red-300 disabled:opacity-50"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </section>
            )}

            {tab === 'referrals' && (
              <section className="overflow-x-auto rounded-xl border border-white/10 bg-white/[0.03] p-5">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-white/10 text-xs uppercase text-slate-400">
                    <tr>
                      <th className="py-3 pr-4">Student</th>
                      <th className="py-3 pr-4">Joined</th>
                      <th className="py-3 pr-4">Influencer</th>
                      <th className="py-3 pr-4">Code</th>
                      <th className="py-3 pr-4">Plan</th>
                      <th className="py-3 pr-4">Discount</th>
                      <th className="py-3">Commission</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.referrals.map((r) => (
                      <tr key={r.id} className="border-b border-white/5 last:border-0">
                        <td className="py-3 pr-4">
                          <div className="font-medium">{r.studentName}</div>
                          <div className="text-[11px] text-slate-500">{r.studentEmail}</div>
                        </td>
                        <td className="py-3 pr-4 text-slate-300">{fmtDate(r.studentJoinedAt)}</td>
                        <td className="py-3 pr-4">
                          <div>{r.influencerName}</div>
                          <div className="text-[11px] text-slate-500">{r.influencerEmail}</div>
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs text-primary-green">{r.referralCode || '—'}</td>
                        <td className="py-3 pr-4 text-slate-300">{r.planName}</td>
                        <td className="py-3 pr-4 text-slate-300">PKR {r.discountAppliedPkr}</td>
                        <td className="py-3 font-semibold text-primary-green">PKR {r.commissionEarnedPkr}</td>
                      </tr>
                    ))}
                    {data.referrals.length === 0 && (
                      <tr><td colSpan={7} className="py-8 text-center text-slate-400">No verified referrals yet.</td></tr>
                    )}
                  </tbody>
                </table>
              </section>
            )}

            {tab === 'ledger' && (
              <section className="overflow-x-auto rounded-xl border border-white/10 bg-white/[0.03] p-5">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-white/10 text-xs uppercase text-slate-400">
                    <tr>
                      <th className="py-3 pr-4">Influencer</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3 pr-4">Total Earned</th>
                      <th className="py-3 pr-4">Paid</th>
                      <th className="py-3 pr-4">Due / Pending</th>
                      <th className="py-3 pr-4">Available</th>
                      <th className="py-3">Forfeited</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.ledger.map((l) => (
                      <tr key={l.influencerId} className="border-b border-white/5 last:border-0">
                        <td className="py-3 pr-4">
                          <div className="font-medium">{l.name}</div>
                          <div className="text-[11px] text-slate-500">{l.email}</div>
                        </td>
                        <td className="py-3 pr-4 text-slate-300">{l.status.replace('_', ' ')}</td>
                        <td className="py-3 pr-4">PKR {l.totalEarnedPkr.toLocaleString()}</td>
                        <td className="py-3 pr-4 text-slate-300">PKR {l.paidPkr.toLocaleString()}</td>
                        <td className="py-3 pr-4 text-amber-300">PKR {l.duePendingPkr.toLocaleString()}</td>
                        <td className="py-3 pr-4 font-semibold text-primary-green">PKR {l.availableBalancePkr.toLocaleString()}</td>
                        <td className="py-3 text-red-300">PKR {l.forfeitedPkr.toLocaleString()}</td>
                      </tr>
                    ))}
                    {data.ledger.length === 0 && (
                      <tr><td colSpan={7} className="py-8 text-center text-slate-400">No partners yet.</td></tr>
                    )}
                  </tbody>
                </table>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  )
}
