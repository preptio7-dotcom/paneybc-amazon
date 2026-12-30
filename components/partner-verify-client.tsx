'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react'

export function PartnerVerifyClient({ token }: { token: string }) {
  const [state, setState] = useState<'loading' | 'success' | 'error'>('loading')
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!token) {
      setState('error')
      setMessage('Missing verification token.')
      return
    }
    let active = true
    fetch(`/api/earn-with-preptio/verify-email?token=${encodeURIComponent(token)}`)
      .then(async (res) => {
        const data = await res.json()
        if (!active) return
        if (!res.ok) throw new Error(data.error || 'Verification failed')
        setState('success')
        setMessage(data.name ? `Thanks, ${data.name}. Your email is verified.` : 'Your email is verified.')
      })
      .catch((err) => {
        if (!active) return
        setState('error')
        setMessage(err.message || 'Verification failed')
      })
    return () => {
      active = false
    }
  }, [token])

  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-white/10 bg-white/[0.03] p-8 text-center">
      {state === 'loading' && (
        <>
          <Loader2 className="mx-auto h-10 w-10 animate-spin text-primary-green" />
          <h1 className="mt-5 text-2xl font-bold">Verifying your email…</h1>
        </>
      )}
      {state === 'success' && (
        <>
          <CheckCircle2 className="mx-auto h-12 w-12 text-primary-green" />
          <h1 className="mt-5 text-2xl font-bold">Email verified!</h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">{message}</p>
          <div className="mt-5 rounded-xl border border-amber-400/30 bg-amber-950/30 p-4 text-sm text-amber-100">
            Your account is under review. Admin will need to authorize your access first.
          </div>
          <Link
            href="/earn-with-preptio/login"
            className="mt-6 inline-flex rounded-xl bg-primary-green px-6 py-3 text-sm font-bold text-[#052e16]"
          >
            Partner Login
          </Link>
        </>
      )}
      {state === 'error' && (
        <>
          <AlertCircle className="mx-auto h-12 w-12 text-red-400" />
          <h1 className="mt-5 text-2xl font-bold">Verification failed</h1>
          <p className="mt-3 text-sm text-slate-300">{message}</p>
          <Link
            href="/earn-with-preptio/login"
            className="mt-6 inline-flex rounded-xl border border-white/20 px-6 py-3 text-sm font-semibold"
          >
            Back to Partner Login
          </Link>
        </>
      )}
    </div>
  )
}
