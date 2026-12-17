'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/auth-context'
import { Button } from '@/components/ui/button'
import { CheckCircle2, Loader2, Lock, ShieldCheck, Upload, Wallet } from 'lucide-react'

type AccessResponse = {
  access: 'full' | 'readonly' | 'blocked'
  enforced: boolean
  rawAccess: 'full' | 'readonly' | 'blocked'
  paidUntil: string | null
  status: string
  locked: boolean
}

export function PaywallGate({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [access, setAccess] = useState<AccessResponse | null>(null)
  const [price, setPrice] = useState<number | null>(null)
  const [checking, setChecking] = useState(true)
  const [error, setError] = useState(false)

  const userId = user?.id
  const userRole = user?.role

  useEffect(() => {
    if (loading) return

    if (!userId) {
      router.replace('/auth/login')
      return
    }

    if (userRole !== 'student') {
      setChecking(false)
      return
    }

    let cancelled = false

    const check = async () => {
      setChecking(true)
      setError(false)
      try {
        const [accessRes, pricingRes] = await Promise.all([
          fetch('/api/me/access', { credentials: 'include', cache: 'no-store' }),
          fetch('/api/public/pricing', { cache: 'no-store' }).catch(() => null),
        ])

        if (cancelled) return

        if (accessRes.status === 401) {
          router.replace('/auth/login')
          return
        }
        if (!accessRes.ok) throw new Error('Failed to check access')

        const accessData = (await accessRes.json()) as AccessResponse
        setAccess(accessData)

        if (pricingRes && pricingRes.ok) {
          const pricing = await pricingRes.json()
          setPrice(Number(pricing.onetimePkr) || Number(pricing.yearlyPkr) || null)
        }
      } catch {
        if (!cancelled) setError(true)
      } finally {
        if (!cancelled) setChecking(false)
      }
    }

    void check()
    return () => {
      cancelled = true
    }
  }, [loading, userId, userRole, router])

  if (loading || (!userId && !error)) {
    return <GateLoading />
  }

  if (!userId) {
    return <GateLoading />
  }

  if (userRole !== 'student') {
    return <>{children}</>
  }

  if (checking) {
    return <GateLoading />
  }

  if (!error && access?.access === 'full') {
    return <>{children}</>
  }

  return <PaywallScreen price={price} locked={Boolean(access?.locked)} error={error} />
}

function GateLoading() {
  return (
    <div className="fixed inset-0 z-[100] flex min-h-screen items-center justify-center bg-[#F8FAFB]">
      <div className="flex flex-col items-center gap-3 text-slate-500">
        <Loader2 className="h-6 w-6 animate-spin text-[#0F7938]" />
        <p className="text-sm">Checking your access…</p>
      </div>
    </div>
  )
}

function PaywallScreen({
  price,
  locked,
  error,
}: {
  price: number | null
  locked: boolean
  error: boolean
}) {
  const handleSignOut = async () => {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {})
    window.location.href = '/auth/login'
  }

  return (
    <div className="fixed inset-0 z-[100] overflow-y-auto bg-[#F8FAFB]">
      <div className="flex min-h-full items-center justify-center px-4 py-10">
        <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xl sm:p-8">
          <div className="mb-6 flex items-center gap-2 text-sm font-semibold text-[#0F7938]">
            <ShieldCheck className="h-5 w-5" />
            Preptio
          </div>

          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#0F7938]/10 text-[#0F7938]">
            <Lock className="h-7 w-7" />
          </div>

          <h1 className="text-center text-2xl font-bold text-slate-900">
            {locked
              ? 'Your account is locked'
              : error
                ? 'Could not verify your access'
                : 'Full access required'}
          </h1>
          <p className="mt-2 text-center text-sm leading-relaxed text-slate-600">
            {locked
              ? 'Your account is locked by an administrator. Contact support to resolve it.'
              : error
                ? 'We could not check your access right now. Please retry in a moment.'
                : 'Pay once to unlock every practice test, mock test, and dashboard feature.'}
          </p>

          {!locked && !error && (
            <>
              <div className="mt-6 rounded-xl border border-emerald-100 bg-emerald-50 p-4 text-center">
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                  One-time payment
                </p>
                <p className="mt-1 text-3xl font-bold text-emerald-800">
                  {price != null ? `PKR ${price.toLocaleString()}` : 'Current price at checkout'}
                </p>
                <p className="mt-1 text-xs text-emerald-700">
                  Lifetime access · no recurring charges
                </p>
              </div>

              <ol className="mt-6 space-y-3 text-sm text-slate-600">
                <li className="flex gap-3">
                  <Wallet className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#0F7938]" />
                  Pay the one-time fee via JazzCash, Easypaisa, or bank transfer.
                </li>
                <li className="flex gap-3">
                  <Upload className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#0F7938]" />
                  Upload your payment proof on the subscription page.
                </li>
                <li className="flex gap-3">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#0F7938]" />
                  Admin verifies it and activates your access.
                </li>
              </ol>

              <Button
                asChild
                className="mt-6 w-full bg-[#0F7938] py-3 text-sm font-semibold text-white hover:bg-[#0c5f2d]"
              >
                <Link href="/buy-subscription">Pay & get access</Link>
              </Button>
            </>
          )}

          {error && (
            <Button
              onClick={() => window.location.reload()}
              className="mt-6 w-full bg-[#0F7938] py-3 text-sm font-semibold text-white hover:bg-[#0c5f2d]"
            >
              Retry
            </Button>
          )}

          {locked && (
            <Button
              asChild
              variant="outline"
              className="mt-6 w-full border-slate-200 py-3 text-sm font-semibold"
            >
              <a href="mailto:support@preptio.com">Contact support</a>
            </Button>
          )}

          <div className="mt-5 rounded-lg border border-blue-100 bg-blue-50 p-4 text-xs leading-relaxed text-blue-800">
            <strong>Your progress is safe.</strong> Results, notes, streaks, and history are saved.
            Nothing has been deleted.
          </div>

          <div className="mt-5 flex flex-col items-center gap-2 text-center text-xs text-slate-500">
            <p>Already submitted a payment? Access activates after admin approval.</p>
            <p>
              Need help?{' '}
              <a className="underline" href="mailto:support@preptio.com">
                support@preptio.com
              </a>
            </p>
            <button
              type="button"
              onClick={handleSignOut}
              className="mt-1 underline underline-offset-2 hover:text-slate-700"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
