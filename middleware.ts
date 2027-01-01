import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// Partner (INFLUENCER) accounts are restricted to the Earn with Preptio portal.
// They must never reach the student dashboard, practice tests, or paywalled areas.
const INFLUENCER_ALLOWED_PAGE_PREFIXES = [
  '/',
  '/about',
  '/pricing',
  '/demo',
  '/subjects',
  '/contact',
  '/institutions',
  '/privacy',
  '/terms',
  '/blog',
  '/auth',
  '/earn-with-preptio',
  '/maintenance',
  '/unsupported-device',
  '/unsupported-region',
  '/llms.txt',
]

const INFLUENCER_ALLOWED_API_PREFIXES = [
  '/api/auth',
  '/api/earn-with-preptio',
  '/api/public',
  '/api/contact',
  '/api/build-version',
  '/api/subscription/payment-methods',
]

function decodedTokenRole(request: NextRequest): string | null {
  const token = request.cookies.get('token')?.value
  if (!token) return null
  try {
    const part = token.split('.')[1]
    if (!part) return null
    const normalized = part.replace(/-/g, '+').replace(/_/g, '/')
    const json = typeof atob === 'function'
      ? atob(normalized)
      : Buffer.from(normalized, 'base64').toString('utf8')
    return JSON.parse(json)?.role ?? null
  } catch {
    return null
  }
}

function hasAllowedPrefix(pathname: string, prefixes: string[]) {
  return prefixes.some((prefix) =>
    prefix === '/' ? pathname === '/' : pathname === prefix || pathname.startsWith(`${prefix}/`)
  )
}

export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname

  if (decodedTokenRole(request) === 'influencer') {
    const isApi = pathname.startsWith('/api/')
    const allowed = isApi
      ? hasAllowedPrefix(pathname, INFLUENCER_ALLOWED_API_PREFIXES)
      : hasAllowedPrefix(pathname, INFLUENCER_ALLOWED_PAGE_PREFIXES)
    if (!allowed) {
      if (isApi) {
        return NextResponse.json({ error: 'Influencer accounts cannot access student routes' }, { status: 403 })
      }
      // Partner dashboard client redirects pending/unverified/banned partners to /pending.
      return NextResponse.redirect(new URL('/earn-with-preptio/dashboard', request.url))
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)',
  ],
}
