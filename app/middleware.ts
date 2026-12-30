import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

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
  const response = NextResponse.next()

  // Strict account separation: INFLUENCER accounts cannot enter the paid student
  // portal. Server-side APIs independently verify the signed JWT + DB status.
  if (decodedTokenRole(request) === 'influencer') {
    const isApi = pathname.startsWith('/api/')
    const allowed = isApi
      ? hasAllowedPrefix(pathname, INFLUENCER_ALLOWED_API_PREFIXES)
      : hasAllowedPrefix(pathname, INFLUENCER_ALLOWED_PAGE_PREFIXES)
    if (!allowed) {
      if (isApi) {
        return NextResponse.json({ error: 'Influencer accounts cannot access student routes' }, { status: 403 })
      }
      return NextResponse.redirect(new URL('/earn-with-preptio/dashboard', request.url))
    }
  }

  // For HTML pages, prevent caching to ensure latest version is always fetched
  if (pathname === '/' || pathname.endsWith('.html')) {
    response.headers.set('Cache-Control', 'public, max-age=0, must-revalidate')
  } else if (pathname.startsWith('/api/')) {
    // API responses shouldn't be cached
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate')
  } else {
    // Static assets can be cached with long TTL (they have hash in filename)
    response.headers.set('Cache-Control', 'public, max-age=31536000, immutable')
  }

  return response
}

export const config = {
  matcher: [
    // Match all routes except these
    '/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)',
  ],
}
