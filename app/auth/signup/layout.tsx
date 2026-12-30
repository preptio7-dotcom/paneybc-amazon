import type { Metadata } from 'next'
import { buildPublicMetadata } from '@/lib/seo'

export const metadata: Metadata = buildPublicMetadata({
  title: 'Sign Up | Preptio',
  description:
    'Create your Preptio account. Paid CA Foundation prep with 4,000+ ICAP MCQs, mock tests, and analytics for a single PKR 500 one-time Lifetime Access fee.',
  path: '/signup',
})

export default function AuthSignupLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <>{children}</>
}
