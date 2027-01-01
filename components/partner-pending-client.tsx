'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Clock3, Loader2, Mail } from 'lucide-react'

export function PartnerPendingClient() {
  const router = useRouter()
  const [status, setStatus] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(true)
  const [resending, setResending] = useState(false)
  const [resendMsg, setResendMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    fetch('/api/earn-with-preptio/status')
      .then(async (res) => {
        if (res.status === 401) {
          router.replace('/earn-with-preptio/login')
          return null
        }
        if (!res.ok) throw new Error('Failed to load status')
        return res.json()
      })
      .then((data) => {
        if (!data) return
        if (data.status === 'active') {
          router.replace('/earn-with-preptio/dashboard')
          return
        }
        setName(data.name || '')
        setStatus(data.status)
      })
      .catch(() => setStatus('error'))
      .finally(() => setLoading(false))
  }, [router])

  async function resendVerification() {
    setResendMsg(null)
    setResending(true)
    try {
      const res = await fetch('/api/earn-with-preptio/resend-verification', { method: 'POST' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Failed to resend verification email')
      setResendMsg({ type: 'success', text: data.message || 'Verification email sent. Please check your inbox.' })
    } catch (err: any) {
      setResendMsg({ type: 'error', text: err.message || 'Failed to resend verification email' })
    } finally {
      setResending(false)
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-white/10 bg-white/[0.03] p-10 text-center">
        <Loader2 className="mx-auto h-9 w-9 animate-spin text-primary-green" />
        <p className="mt-4 text-sm text-slate-300">Checking your application status…</p>
      </div>
    )
  }

  const isBanned = status === 'banned'
  const isEmailPending = status === 'pending_verification'

  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-amber-400/30 bg-amber-950/20 p-8 text-center">
      <Clock3 className="mx-auto h-12 w-12 text-amber-400" />
      <h1 className="mt-5 text-2xl font-bold">
        {isBanned ? 'Partner account banned' : isEmailPending ? 'Verify your email' : 'Application under review'}
      </h1>
      <p className="mt-4 text-sm leading-relaxed text-slate-200">
        {isBanned
          ? 'Your partner account has been banned. Your referral code is disabled and any pending or available balance was forfeited under the Partner Agreement.'
          : isEmailPending
            ? 'Please verify your email address using the link we sent you. After email verification, your application will be reviewed by admin before your partner dashboard is activated.'
            : 'Your account is under review. Admin will need to authorize your access first.'}
      </p>
      {name && !isBanned && (
        <p className="mt-3 text-xs text-slate-400">Applicant: {name}</p>
      )}
      {resendMsg && (
        <div
          className={`mt-5 rounded-lg border px-4 py-3 text-sm ${
            resendMsg.type === 'success'
              ? 'border-emerald-400/30 bg-emerald-950/30 text-emerald-100'
              : 'border-red-500/40 bg-red-950/30 text-red-200'
          }`}
        >
          {resendMsg.text}
        </div>
      )}

      <div className="mt-6 flex flex-col items-center gap-3">
        {isEmailPending && (
          <button
            type="button"
            onClick={resendVerification}
            disabled={resending}
            className="inline-flex items-center gap-2 rounded-xl bg-primary-green px-6 py-3 text-sm font-bold text-[#052e16] disabled:opacity-60"
          >
            {resending ? <Loader2 size={16} className="animate-spin" /> : <Mail size={16} />}
            {resending ? 'Sending...' : 'Resend verification email'}
          </button>
        )}
        <Link
          href="/"
          className="inline-flex rounded-xl border border-white/15 px-6 py-3 text-sm font-semibold text-slate-200 hover:bg-white/5"
        >
          Back to main site
        </Link>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="text-xs font-semibold text-slate-400 hover:text-white"
        >
          Refresh status
        </button>
      </div>
    </div>
  )
}
