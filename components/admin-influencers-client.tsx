'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { AdminHeader } from '@/components/admin-header'
import { useToast } from '@/hooks/use-toast'
import { AlertCircle, Loader2, Search, Trash2, X, Eye } from 'lucide-react'

type Influencer = {
  id: string
  name: string
  email: string
  userCreatedAt: string
  whatsappNumber: string
  socialPlatforms: string[]
  socialHandles: unknown
  status: 'pending_verification' | 'pending_approval' | 'active' | 'banned'
  referralCode: string | null
  paymentMethod: string
  accountTitle: string
  accountNumberOrId: string
  emailVerifiedAt: string | null
  conversionCount: number
  forfeitedBalancePkr: number
  financials: {
    totalEarnedPkr: number
    totalWithdrawnPkr: number
    withdrawalPendingPkr: number
    availableBalancePkr: number
  }
}

type Plan = {
  id: string
  name: string
  basePricePkr: number
  globalDiscountPkr: number
  globalCommissionPkr: number
  studentPricePkr: number
}

type ResponseData = {
  influencers: Influencer[]
  total: number
  page: number
  totalPages: number
  counts: Record<string, number>
  plan: Plan | null
  config: { minWithdrawalPkr: number; inactivityDays: number }
}

export function AdminInfluencersClient() {
  const { toast } = useToast()
  const toastRef = useRef(toast)
  toastRef.current = toast
  const [data, setData] = useState<ResponseData | null>(null)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('all')
  const [search, setSearch] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [codeDraft, setCodeDraft] = useState<Record<string, string>>({})
  const [rates, setRates] = useState({ discount: '', commission: '', minWithdrawal: '', notify: false })
  const [announcement, setAnnouncement] = useState({ title: '', message: '', sendEmail: false })
  const [savingRates, setSavingRates] = useState(false)
  const [savingAnnouncement, setSavingAnnouncement] = useState(false)
  const [runningInactivity, setRunningInactivity] = useState(false)
  const [selected, setSelected] = useState<Influencer | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const qs = new URLSearchParams({ page: String(page), status, search })
      const res = await fetch(`/api/admin/influencers?${qs.toString()}`)
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body.error || 'Failed to load influencers')
      setData(body)
      setRates((prev) => ({
        ...prev,
        discount: body.plan ? String(body.plan.globalDiscountPkr) : prev.discount,
        commission: body.plan ? String(body.plan.globalCommissionPkr) : prev.commission,
        minWithdrawal: String(body.config?.minWithdrawalPkr ?? ''),
      }))
    } catch (err: any) {
      toastRef.current({ title: 'Error', description: err.message, variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }, [page, status, search])

  useEffect(() => {
    load()
  }, [load])

  async function updateInfluencer(id: string, payload: Record<string, unknown>, successText: string) {
    setBusyId(id)
    try {
      const res = await fetch(`/api/admin/influencers/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const body = await res.json()
      if (!res.ok) throw new Error(body.error || 'Action failed')
      toastRef.current({ title: 'Success', description: successText })
      await load()
    } catch (err: any) {
      toastRef.current({ title: 'Error', description: err.message, variant: 'destructive' })
    } finally {
      setBusyId(null)
    }
  }

  async function saveRates(e: React.FormEvent) {
    e.preventDefault()
    setSavingRates(true)
    try {
      const res = await fetch('/api/admin/influencers/rates', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          globalDiscountPkr: Number(rates.discount),
          globalCommissionPkr: Number(rates.commission),
          minWithdrawalPkr: Number(rates.minWithdrawal),
          notifyPartners: rates.notify,
        }),
      })
      const body = await res.json()
      if (!res.ok) throw new Error(body.error || 'Failed to save rates')
      toastRef.current({ title: 'Saved', description: 'Global rates updated; partners notified via dashboard banner.' })
      await load()
    } catch (err: any) {
      toastRef.current({ title: 'Error', description: err.message, variant: 'destructive' })
    } finally {
      setSavingRates(false)
    }
  }

  async function createAnnouncement(e: React.FormEvent) {
    e.preventDefault()
    setSavingAnnouncement(true)
    try {
      const res = await fetch('/api/admin/influencers/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(announcement),
      })
      const body = await res.json()
      if (!res.ok) throw new Error(body.error || 'Failed to create announcement')
      setAnnouncement({ title: '', message: '', sendEmail: false })
      toastRef.current({ title: 'Published', description: 'Partner announcement is live.' })
    } catch (err: any) {
      toastRef.current({ title: 'Error', description: err.message, variant: 'destructive' })
    } finally {
      setSavingAnnouncement(false)
    }
  }

  async function runInactivity() {
    setRunningInactivity(true)
    try {
      const res = await fetch('/api/admin/influencers/inactivity', { method: 'POST' })
      const body = await res.json()
      if (!res.ok) throw new Error(body.error || 'Cleanup failed')
      toastRef.current({
        title: 'Inactivity cleanup complete',
        description: `${body.deactivatedCount} referral code(s) deactivated.`,
      })
      await load()
    } catch (err: any) {
      toastRef.current({ title: 'Error', description: err.message, variant: 'destructive' })
    } finally {
      setRunningInactivity(false)
    }
  }

  const statusBadge = (s: Influencer['status']) =>
    s === 'active'
      ? 'bg-emerald-500/15 text-emerald-300'
      : s === 'banned'
        ? 'bg-red-500/15 text-red-300'
        : s === 'pending_approval'
          ? 'bg-amber-500/15 text-amber-300'
          : 'bg-slate-500/20 text-slate-300'

  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-100">
      <AdminHeader />
      <main className="mx-auto max-w-7xl space-y-8 px-4 pb-10 pt-[72px] lg:pt-[84px]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-heading text-2xl font-bold md:text-3xl">Earn with Preptio — Influencers</h1>
            <p className="mt-1 text-sm text-slate-400">
              Approve partners, assign referral codes and configure global program rates.
            </p>
          </div>
          <button
            onClick={runInactivity}
            disabled={runningInactivity}
            className="self-start rounded-lg border border-white/15 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-white/5 disabled:opacity-50"
          >
            {runningInactivity ? 'Running…' : `Run ${data?.config.inactivityDays ?? 90}-day inactivity cleanup`}
          </button>
        </div>

        {/* Global rates */}
        <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
          <h2 className="text-lg font-bold">Global program rates</h2>
          <p className="mt-1 text-xs text-slate-400">
            {data?.plan ? `${data.plan.name} · Base student price PKR ${data.plan.basePricePkr}` : 'No active plan'}
            {' · '}Uniform for all partners; changes apply to future signups only.
          </p>
          <form onSubmit={saveRates} className="mt-4 grid gap-4 sm:grid-cols-4 sm:items-end">
            <label className="block text-sm">
              <span className="text-slate-300">Student discount (PKR)</span>
              <input
                type="number"
                min={0}
                required
                value={rates.discount}
                onChange={(e) => setRates({ ...rates, discount: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0b1120] px-3 py-2.5 text-white"
              />
            </label>
            <label className="block text-sm">
              <span className="text-slate-300">Commission / student (PKR)</span>
              <input
                type="number"
                min={0}
                required
                value={rates.commission}
                onChange={(e) => setRates({ ...rates, commission: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0b1120] px-3 py-2.5 text-white"
              />
            </label>
            <label className="block text-sm">
              <span className="text-slate-300">Min withdrawal (PKR)</span>
              <input
                type="number"
                min={0}
                required
                value={rates.minWithdrawal}
                onChange={(e) => setRates({ ...rates, minWithdrawal: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0b1120] px-3 py-2.5 text-white"
              />
            </label>
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={rates.notify}
                  onChange={(e) => setRates({ ...rates, notify: e.target.checked })}
                  className="h-4 w-4 accent-emerald-400"
                />
                Email active partners
              </label>
              <button
                type="submit"
                disabled={savingRates}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary-green px-4 py-2.5 text-sm font-bold text-[#052e16] disabled:opacity-50"
              >
                {savingRates && <Loader2 className="h-4 w-4 animate-spin" />} Save rates
              </button>
            </div>
          </form>
        </section>

        {/* Partner announcement */}
        <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
          <h2 className="text-lg font-bold">Partner announcement</h2>
          <form onSubmit={createAnnouncement} className="mt-4 grid gap-4 md:grid-cols-3">
            <label className="block text-sm md:col-span-1">
              <span className="text-slate-300">Title</span>
              <input
                required
                value={announcement.title}
                onChange={(e) => setAnnouncement({ ...announcement, title: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0b1120] px-3 py-2.5 text-white"
              />
            </label>
            <label className="block text-sm md:col-span-2">
              <span className="text-slate-300">Message</span>
              <input
                required
                value={announcement.message}
                onChange={(e) => setAnnouncement({ ...announcement, message: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0b1120] px-3 py-2.5 text-white"
              />
            </label>
            <div className="flex items-center justify-between gap-3 md:col-span-3">
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={announcement.sendEmail}
                  onChange={(e) => setAnnouncement({ ...announcement, sendEmail: e.target.checked })}
                  className="h-4 w-4 accent-emerald-400"
                />
                Also broadcast email to active partners
              </label>
              <button
                type="submit"
                disabled={savingAnnouncement}
                className="rounded-lg bg-primary-green px-5 py-2.5 text-sm font-bold text-[#052e16] disabled:opacity-50"
              >
                {savingAnnouncement ? 'Publishing…' : 'Publish announcement'}
              </button>
            </div>
          </form>
        </section>

        {/* Filters */}
        <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap gap-2">
              {[
                ['all', 'All'],
                ['pending_approval', 'Pending Approval'],
                ['active', 'Active'],
                ['banned', 'Banned'],
                ['pending_verification', 'Unverified'],
              ].map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => { setStatus(key); setPage(1) }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    status === key
                      ? 'bg-primary-green text-[#052e16]'
                      : 'border border-white/15 text-slate-300 hover:bg-white/5'
                  }`}
                >
                  {label} {data?.counts?.[key] != null ? `(${data.counts[key]})` : ''}
                </button>
              ))}
            </div>
            <div className="relative w-full md:w-72">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              <input
                placeholder="Search name, email or code"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                className="w-full rounded-lg border border-white/15 bg-[#0b1120] py-2 pl-9 pr-3 text-sm text-white"
              />
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="h-7 w-7 animate-spin text-primary-green" /></div>
          ) : !data?.influencers.length ? (
            <p className="py-12 text-center text-sm text-slate-400">No influencers found.</p>
          ) : (
            <div className="mt-5 space-y-3">
              {data.influencers.map((p) => (
                <div key={p.id} className="rounded-xl border border-white/10 bg-[#0b1120] p-4">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelected(p)}
                          className="font-bold text-left hover:text-primary-green hover:underline"
                          title="Open full influencer details"
                        >
                          {p.name}
                        </button>
                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${statusBadge(p.status)}`}>
                          {p.status.replace('_', ' ')}
                        </span>
                        {p.referralCode && (
                          <code className="rounded bg-emerald-500/10 px-2 py-0.5 text-xs text-primary-green">
                            {p.referralCode}
                          </code>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-400">{p.email} · WhatsApp {p.whatsappNumber}</p>
                      <p className="mt-1 text-xs text-slate-400">
                        Platforms: {(Array.isArray(p.socialPlatforms) ? p.socialPlatforms : []).join(', ') || '—'}
                        {p.socialHandles ? ` · ${String(p.socialHandles)}` : ''}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Payout: {p.paymentMethod} · {p.accountTitle} · {p.accountNumberOrId}
                      </p>
                      <p className="mt-2 text-xs text-slate-300">
                        Conversions: {p.conversionCount} · Earned: PKR {p.financials.totalEarnedPkr.toLocaleString()} ·
                        Available: <span className="font-semibold text-primary-green">PKR {p.financials.availableBalancePkr.toLocaleString()}</span> ·
                        Forfeited: PKR {p.forfeitedBalancePkr.toLocaleString()}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelected(p)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/5"
                      >
                        <Eye size={13} /> Review
                      </button>
                      {(p.status === 'pending_approval' || p.status === 'pending_verification') && (
                        <button
                          disabled={busyId === p.id}
                          onClick={() => updateInfluencer(p.id, { action: 'authorize' }, `${p.name} authorized`)}
                          className="rounded-lg bg-primary-green px-3 py-1.5 text-xs font-bold text-[#052e16] disabled:opacity-50"
                        >
                          Authorize
                        </button>
                      )}
                      {p.status === 'banned' && (
                        <button
                          disabled={busyId === p.id}
                          onClick={() => updateInfluencer(p.id, { action: 'unban' }, `${p.name} unbanned`)}
                          className="rounded-lg bg-primary-green px-3 py-1.5 text-xs font-bold text-[#052e16] disabled:opacity-50"
                        >
                          Unban
                        </button>
                      )}
                      {p.status === 'active' && (
                        <>
                          <button
                            disabled={busyId === p.id}
                            onClick={() => {
                              if (!window.confirm(`Ban ${p.name}? Their code will be disabled and available balance forfeited.`)) return
                              updateInfluencer(p.id, { action: 'ban' }, `${p.name} banned`)
                            }}
                            className="rounded-lg border border-red-500/40 px-3 py-1.5 text-xs font-semibold text-red-300 disabled:opacity-50"
                          >
                            Ban
                          </button>
                          <div className="flex items-center gap-1">
                            <input
                              placeholder="Set code"
                              value={codeDraft[p.id] ?? ''}
                              onChange={(e) => setCodeDraft({ ...codeDraft, [p.id]: e.target.value })}
                              className="w-28 rounded-lg border border-white/15 bg-[#121c30] px-2 py-1.5 text-xs uppercase text-white"
                            />
                            <button
                              disabled={busyId === p.id || !(codeDraft[p.id] || '').trim()}
                              onClick={() =>
                                updateInfluencer(
                                  p.id,
                                  { action: 'assign_code', referralCode: codeDraft[p.id] },
                                  'Referral code assigned'
                                )
                              }
                              className="rounded-lg border border-emerald-400/40 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 disabled:opacity-40"
                            >
                              Assign
                            </button>
                          </div>
                        </>
                      )}
                      <button
                        disabled={busyId === p.id}
                        onClick={() => {
                          if (!window.confirm(`Permanently delete ${p.name}?`)) return
                          updateInfluencer(p.id, { action: 'delete' }, 'Influencer deleted')
                        }}
                        className="rounded-lg border border-white/15 p-2 text-slate-400 hover:text-red-300"
                        title="Delete influencer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {data && data.totalPages > 1 && (
            <div className="mt-5 flex items-center justify-center gap-3 text-sm">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded-lg border border-white/15 px-3 py-1.5 disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-slate-400">Page {page} of {data.totalPages}</span>
              <button
                disabled={page >= data.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-lg border border-white/15 px-3 py-1.5 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </section>

        {selected && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setSelected(null)}>
            <div
              className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-white/10 bg-[#0f172a] p-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Influencer review</p>
                  <h2 className="mt-1 text-xl font-bold text-white">{selected.name}</h2>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${statusBadge(selected.status)}`}>
                      {selected.status.replace('_', ' ')}
                    </span>
                    {selected.referralCode && (
                      <code className="rounded bg-emerald-500/10 px-2 py-0.5 text-xs text-primary-green">{selected.referralCode}</code>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="rounded-lg border border-white/10 p-2 text-slate-400 hover:bg-white/5 hover:text-white"
                  aria-label="Close"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {[
                  ['Full name', selected.name],
                  ['Email', selected.email],
                  ['WhatsApp number', selected.whatsappNumber],
                  ['Status', selected.status.replace(/_/g, ' ')],
                  ['Email verified at', selected.emailVerifiedAt ? new Date(selected.emailVerifiedAt).toLocaleString() : 'Not verified'],
                  ['Account created at', selected.userCreatedAt ? new Date(selected.userCreatedAt).toLocaleString() : '—'],
                  ['Referral code', selected.referralCode || 'Not assigned'],
                  ['Social platforms', (Array.isArray(selected.socialPlatforms) ? selected.socialPlatforms : []).join(', ') || '—'],
                  ['Social handles / links', typeof selected.socialHandles === 'string' ? selected.socialHandles : (selected.socialHandles ? JSON.stringify(selected.socialHandles) : '—')],
                  ['Payment method', selected.paymentMethod || '—'],
                  ['Account title', selected.accountTitle || '—'],
                  ['Account number / IBAN', selected.accountNumberOrId || '—'],
                  ['Total conversions', String(selected.conversionCount ?? 0)],
                  ['Total earned (PKR)', `PKR ${Number(selected.financials?.totalEarnedPkr || 0).toLocaleString()}`],
                  ['Available balance (PKR)', `PKR ${Number(selected.financials?.availableBalancePkr || 0).toLocaleString()}`],
                  ['Withdrawn (PKR)', `PKR ${Number(selected.financials?.totalWithdrawnPkr || 0).toLocaleString()}`],
                  ['Pending withdrawals (PKR)', `PKR ${Number(selected.financials?.withdrawalPendingPkr || 0).toLocaleString()}`],
                  ['Forfeited balance (PKR)', `PKR ${Number(selected.forfeitedBalancePkr || 0).toLocaleString()}`],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</p>
                    <p className="mt-1 break-words text-sm text-slate-100">{value}</p>
                  </div>
                ))}
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
                {(selected.status === 'pending_approval' || selected.status === 'pending_verification') && (
                  <button
                    disabled={busyId === selected.id}
                    onClick={async () => { await updateInfluencer(selected.id, { action: 'authorize' }, `${selected.name} authorized`); setSelected(null) }}
                    className="rounded-lg bg-primary-green px-4 py-2 text-xs font-bold text-[#052e16] disabled:opacity-50"
                  >
                    Authorize
                  </button>
                )}
                {selected.status === 'active' && (
                  <button
                    disabled={busyId === selected.id}
                    onClick={async () => {
                      if (!window.confirm(`Ban ${selected.name}? Their code will be disabled and available balance forfeited.`)) return
                      await updateInfluencer(selected.id, { action: 'ban' }, `${selected.name} banned`)
                      setSelected(null)
                    }}
                    className="rounded-lg border border-red-500/40 px-4 py-2 text-xs font-semibold text-red-300 disabled:opacity-50"
                  >
                    Ban influencer
                  </button>
                )}
                {selected.status === 'banned' && (
                  <button
                    disabled={busyId === selected.id}
                    onClick={async () => {
                      await updateInfluencer(selected.id, { action: 'unban' }, `${selected.name} unbanned`)
                      setSelected(null)
                    }}
                    className="rounded-lg bg-primary-green px-4 py-2 text-xs font-bold text-[#052e16] disabled:opacity-50"
                  >
                    Unban influencer
                  </button>
                )}
                <button
                  disabled={busyId === selected.id}
                  onClick={async () => {
                    if (!window.confirm(`Permanently delete ${selected.name}?`)) return
                    await updateInfluencer(selected.id, { action: 'delete' }, 'Influencer deleted')
                    setSelected(null)
                  }}
                  className="rounded-lg border border-white/15 px-4 py-2 text-xs font-semibold text-slate-300 hover:text-red-300 disabled:opacity-50"
                >
                  Delete influencer
                </button>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="ml-auto rounded-lg border border-white/15 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-white/5"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        <p className="flex items-center gap-2 text-xs text-slate-500">
          <AlertCircle size={14} /> Rate changes and bans never rewrite historical referral transactions.
        </p>
      </main>
    </div>
  )
}
