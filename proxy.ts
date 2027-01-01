import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { applySecurityHeaders } from '@/lib/security-headers'
import { authHref } from '@/lib/auth-redirect'
import { neon } from '@neondatabase/serverless'
import type { NeonQueryFunction } from '@neondatabase/serverless'

const globalForMiddleware = global as unknown as {
  neonSql?: NeonQueryFunction<false, false>
}

const BLOCKED_MESSAGE =
  'Access Denied. Your IP address has been blocked due to suspicious activity. If you believe this is an error, contact support@preptio.com'

// ─── In‑process maintenance cache (60 s TTL) ────────────────────────────────────────
const maintenanceCache = { value: false as boolean, expiresAt: 0 };

async function fetchMaintenanceMode(request: NextRequest) {
  // Return cached result if still fresh
  if (Date.now() < maintenanceCache.expiresAt) {
    return maintenanceCache.value;
  }
  try {
    const statusUrl = new URL('/api/public/maintenance-status', request.url);
    const response = await fetch(statusUrl, {
      cache: 'no-store',
      headers: {
        'x-preptio-internal': '1',
      },
    });
    if (!response.ok) return false;
    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return false;
    const payload = await response.json();
    const result = Boolean(payload?.isMaintenanceMode);
    // Cache for 60 seconds
    maintenanceCache.value = result;
    maintenanceCache.expiresAt = Date.now() + 60_000;
    return result;
  } catch (error) {
    console.error('Maintenance check failed', error);
    return false;
  }
}

// ─── Per-IP in-process cache (15s TTL) ────────────────────────────────────────
const ipCache = new Map<string, { result: { isBlocked: boolean; blockedReason?: string }; expiresAt: number }>()

// ─── Per-token paywall cache (15s TTL) ────────────────────────────────────────
const accessCache = new Map<string, { access: string; expiresAt: number }>()

async function fetchAccessStatus(request: NextRequest): Promise<string | null> {
  const token = request.cookies.get('token')?.value
  if (!token) return null

  const cached = accessCache.get(token)
  if (cached && Date.now() < cached.expiresAt) return cached.access

  try {
    const response = await fetch(new URL('/api/me/access', request.url), {
      cache: 'no-store',
      headers: {
        cookie: request.headers.get('cookie') || '',
        'x-preptio-internal': '1',
      },
    })
    if (!response.ok) return 'full'
    const payload = await response.json()
    const access = String(payload?.access || 'full')
    accessCache.set(token, { access, expiresAt: Date.now() + 15_000 })
    return access
  } catch (error) {
    console.error('Access check failed', error)
    // Fail open: the test APIs still enforce access.
    return 'full'
  }
}

// Partner (INFLUENCER) accounts are restricted to the Earn with Preptio portal.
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

function hasAllowedPrefix(pathname: string, prefixes: string[]) {
  return prefixes.some((prefix) =>
    prefix === '/' ? pathname === '/' : pathname === prefix || pathname.startsWith(`${prefix}/`)
  )
}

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

const PAYWALL_PAGE_PREFIXES = [
  '/practice',
  '/financial-statements',
  '/weak-area',
  '/wrong-answers',
  '/review',
  '/notes',
  '/study-planner',
  '/study-session',
  '/analytics',
  '/results',
  '/custom-quiz',
  '/custom-test',
  '/exam-simulator',
  '/test',
  '/tutor',
]

function isPaywallPage(pathname: string) {
  if (pathname === '/paywall') return false
  // /practice itself redirects to /demo; its sub-routes stay gated.
  if (pathname === '/practice') return false
  if (pathname.startsWith('/subjects/')) return true
  return PAYWALL_PAGE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  )
}

function normalizeIp(raw: string) {
  return raw.split(',')[0].trim().replace(/^::ffff:/i, '')
}

async function fetchIpAccessStatus(request: NextRequest) {
  const rawIp = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || request.headers.get('cf-connecting-ip') || ''
  const ip = normalizeIp(rawIp)
  if (!ip) return { isBlocked: false }

  const cached = ipCache.get(ip)
  if (cached && Date.now() < cached.expiresAt) return cached.result

  try {
    if (!globalForMiddleware.neonSql) {
      globalForMiddleware.neonSql = neon(process.env.DATABASE_URL!)
    }
    const sql = globalForMiddleware.neonSql

    // One round-trip instead of three sequential queries.
    const parts = ip.split('.')
    const subnetPrefix = parts.length === 4 ? `${parts[0]}.${parts[1]}.${parts[2]}.0/24` : ''
    const rows = await sql`
      SELECT
        EXISTS (SELECT 1 FROM whitelisted_ips WHERE ip_address = ${ip} LIMIT 1) AS whitelisted,
        (SELECT reason FROM blocked_ips WHERE ip_address = ${ip} AND is_active = true LIMIT 1) AS blocked_reason,
        (SELECT reason FROM blocked_ips WHERE ip_address = ${subnetPrefix} AND is_active = true AND is_subnet = true LIMIT 1) AS subnet_reason
    `
    const record = (rows[0] || {}) as {
      whitelisted?: boolean
      blocked_reason?: string | null
      subnet_reason?: string | null
    }

    let result: { isBlocked: boolean; blockedReason?: string } = { isBlocked: false }
    if (!record.whitelisted) {
      const reason = record.blocked_reason || (parts.length === 4 ? record.subnet_reason : null)
      if (reason) result = { isBlocked: true, blockedReason: String(reason) }
    }

    ipCache.set(ip, { result, expiresAt: Date.now() + 15_000 })
    return result
  } catch (error) {
    console.error('Blocked IP check failed', error)
    return { isBlocked: false }
  }
}

function blockedHtmlResponse() {
  return new NextResponse(
    `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Access Denied</title><style>body{font-family:Arial,sans-serif;background:#f8fafb;margin:0;display:flex;min-height:100vh;align-items:center;justify-content:center;padding:24px;color:#1a202c}.card{max-width:640px;background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:28px;box-shadow:0 12px 24px rgba(15,23,42,.08)}h1{margin:0 0 12px;font-size:28px;color:#0f7938}p{margin:0;line-height:1.6;color:#4a5568}</style></head><body><div class="card"><h1>Access Denied</h1><p>${BLOCKED_MESSAGE}</p></div></body></html>`,
    {
      status: 403,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
      },
    }
  )
}

export default async function proxy(request: NextRequest) {
  const token = request.cookies.get('token')?.value
  const superAdminToken = request.cookies.get('super_admin_session')?.value
  const { pathname } = request.nextUrl

  const isAdminLoginPage = pathname === '/admin/login'
  const isAdminForgotPasswordPage = pathname === '/admin/forgot-password'
  const isAdminRoute = pathname.startsWith('/admin') && !isAdminLoginPage && !isAdminForgotPasswordPage
  const isProtectedRoute =
    pathname.startsWith('/dashboard') || (pathname.startsWith('/admin') && !isAdminLoginPage && !isAdminForgotPasswordPage)
  const isSecretAdminRoute = pathname.startsWith('/sKy9108-3~620_admin')
  const isSecretAdminLoginPage = pathname === '/sKy9108-3~620_admin/login'
  const isSecretAdminLogoutPage = pathname === '/sKy9108-3~620_admin/logout'

  const isMaintenancePage = pathname === '/maintenance'
  const isUnsupportedPage = pathname === '/unsupported-device'
  const isApiRoute = pathname.startsWith('/api')
  const isPublicApi = pathname.startsWith('/api/public')
  const isStaticAsset = pathname.startsWith('/_next') || pathname.includes('.')

  const isInternalBypassRoute =
    pathname.startsWith('/api/public/maintenance-status') || pathname.startsWith('/api/public/ip-security/access')

  if (isInternalBypassRoute) {
    return applySecurityHeaders(NextResponse.next(), request)
  }

  // Strict portal separation: influencer accounts may never enter the student
  // dashboard, paywalled practice areas, or student APIs.
  if (decodedTokenRole(request) === 'influencer') {
    const allowed = isApiRoute
      ? hasAllowedPrefix(pathname, INFLUENCER_ALLOWED_API_PREFIXES)
      : hasAllowedPrefix(pathname, INFLUENCER_ALLOWED_PAGE_PREFIXES)
    if (!allowed) {
      if (isApiRoute) {
        return applySecurityHeaders(
          NextResponse.json({ error: 'Influencer accounts cannot access student routes' }, { status: 403 }),
          request
        )
      }
      // Partner dashboard client sends pending/unverified/banned partners to /pending.
      return applySecurityHeaders(
        NextResponse.redirect(new URL('/earn-with-preptio/dashboard', request.url)),
        request
      )
    }
  }

  // Global blocked-IP enforcement for all routes and endpoints.
  if (!isStaticAsset) {
    const ipAccess = await fetchIpAccessStatus(request)
    if (ipAccess.isBlocked) {
      if (isApiRoute) {
        return applySecurityHeaders(
          NextResponse.json(
            {
              error: BLOCKED_MESSAGE,
            },
            { status: 403 }
          ),
          request
        )
      }

      return applySecurityHeaders(blockedHtmlResponse(), request)
    }
  }

  let isMaintenanceMode = false
  if (!isApiRoute && !isPublicApi && !isStaticAsset) {
    isMaintenanceMode = await fetchMaintenanceMode(request)
  }

  if (!isApiRoute && !isSecretAdminRoute && !isMaintenancePage && !isUnsupportedPage && !isPublicApi && !isStaticAsset) {
    if (isMaintenanceMode) {
      return applySecurityHeaders(NextResponse.rewrite(new URL('/maintenance', request.url)), request)
    }
  }

  // Paywall enforcement for authenticated users on app/feature pages.
  // /dashboard keeps its own client-side gate.
  if (!isApiRoute && !isStaticAsset && token && isPaywallPage(pathname)) {
    const access = await fetchAccessStatus(request)
    if (access && access !== 'full') {
      return applySecurityHeaders(NextResponse.rewrite(new URL('/paywall', request.url)), request)
    }
  }

  // Login/signup validate the session through /api/auth/me and then resolve returnTo.
  // A cookie alone may be expired; redirecting it here also discards the requested discussion.

  if (!isApiRoute && isProtectedRoute && !token) {
    return applySecurityHeaders(NextResponse.redirect(new URL(authHref('login', pathname + request.nextUrl.search), request.url)), request)
  }

  if (!isApiRoute && isAdminRoute && token) {
    try {
      const meUrl = new URL('/api/auth/me', request.url)
      const meResponse = await fetch(meUrl, {
        cache: 'no-store',
        headers: {
          cookie: request.headers.get('cookie') || '',
          'x-preptio-internal': '1',
        },
      })
      if (!meResponse.ok) {
        return applySecurityHeaders(NextResponse.redirect(new URL('/auth/login', request.url)), request)
      }
      const meData = await meResponse.json()
      const role = meData?.user?.role
      if (role !== 'admin' && role !== 'super_admin') {
        const destination = role === 'influencer' ? '/earn-with-preptio/dashboard' : '/dashboard'
        return applySecurityHeaders(NextResponse.redirect(new URL(destination, request.url)), request)
      }
    } catch (error) {
      console.error('Admin role check failed', error)
      return applySecurityHeaders(NextResponse.redirect(new URL('/auth/login', request.url)), request)
    }
  }

  if (!isApiRoute && isSecretAdminRoute && !isSecretAdminLoginPage && !isSecretAdminLogoutPage && !superAdminToken) {
    return applySecurityHeaders(NextResponse.redirect(new URL('/sKy9108-3~620_admin/login', request.url)), request)
  }

  if (!isApiRoute && isSecretAdminLoginPage && superAdminToken) {
    return applySecurityHeaders(NextResponse.redirect(new URL('/sKy9108-3~620_admin/dashboard', request.url)), request)
  }

  return applySecurityHeaders(NextResponse.next(), request)
}

export const config = {
  matcher: [
    // Protected UI routes
    '/admin/:path*',
    '/dashboard/:path*',
    '/sKy9108-3~620_admin/:path*',
    // Student feature pages covered by the paywall
    '/practice/:path*',
    '/subjects/:path*',
    '/financial-statements/:path*',
    '/weak-area/:path*',
    '/wrong-answers/:path*',
    '/review/:path*',
    '/notes/:path*',
    '/study-planner/:path*',
    '/study-session/:path*',
    '/analytics/:path*',
    '/results/:path*',
    '/custom-quiz/:path*',
    '/custom-test/:path*',
    '/exam-simulator/:path*',
    '/test/:path*',
    '/tutor/:path*',
    // Protected API routes (excluding public APIs handled early in the code)
    '/api/:path*',
  ],
}
