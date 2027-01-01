'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AlertCircle, Loader2 } from 'lucide-react'

export function PartnerLoginClient() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, portal: 'partner' }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Login failed')
      if (data.user?.role !== 'influencer') {
        throw new Error('This login is for partner accounts only. Use the student login for student accounts.')
      }
      router.replace(
        data.user.influencerStatus === 'active'
          ? '/earn-with-preptio/dashboard'
          : '/earn-with-preptio/pending'
      )
    } catch (err: any) {
      setError(err.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-white/10 bg-white/[0.03] p-8">
      <Link href="/earn-with-preptio" className="text-sm font-semibold text-primary-green hover:underline">
        ? Back to Earn with Preptio
      </Link>
      <h1 className="mt-5 text-2xl font-bold">Partner Login</h1>
      <p className="mt-2 text-sm text-slate-400">
        Sign in with your approved partner email to view earnings and referral codes.
      </p>

      {error && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setError('')}>
          <div className="w-full max-w-sm rounded-2xl border border-red-500/30 bg-[#111a2e] p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start gap-3">
              <div className="mt-0.5 rounded-full bg-red-500/15 p-2 text-red-300">
                <AlertCircle className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-bold text-white">Login failed</h2>
                <p className="mt-1 text-sm text-slate-300 break-words">{error}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setError('')}
              className="mt-5 w-full rounded-lg bg-primary-green px-4 py-2.5 text-sm font-bold text-[#052e16]"
            >
              OK
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <label className="block text-sm">
          <span className="text-slate-300">Partner email</span>
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0b1120] px-3 py-2.5 text-white outline-none focus:border-primary-green"
          />
        </label>
        <label className="block text-sm">
          <span className="text-slate-300">Password</span>
          <input
            required
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0b1120] px-3 py-2.5 text-white outline-none focus:border-primary-green"
          />
        </label>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary-green px-6 py-3 text-sm font-bold text-[#052e16] disabled:opacity-60"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          Sign in
        </button>
      </form>

      <p className="mt-4 text-center text-sm">
        <Link href="/auth/forgot-password" className="text-slate-400 hover:text-white underline-offset-4 hover:underline">
          Forgot password?
        </Link>
      </p>

      <p className="mt-6 text-center text-xs text-slate-400">
        Not a partner yet?{' '}
        <Link href="/earn-with-preptio/signup" className="font-semibold text-primary-green hover:underline">
          Apply to join
        </Link>
      </p>
    </div>
  )
}
