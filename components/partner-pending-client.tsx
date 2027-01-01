'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Clock3, Loader2 } from 'lucide-react'

export function PartnerPendingClient() {
  const router = useRouter()
  const [status, setStatus] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(true)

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
      <div className="mt-6 flex flex-col items-center gap-3">
        <Link
          href="/"
          className="inline-flex rounded-xl bg-primary-green px-6 py-3 text-sm font-bold text-[#052e16]"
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
