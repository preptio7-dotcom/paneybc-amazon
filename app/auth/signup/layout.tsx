import type { Metadata } from 'next'
import { buildPublicMetadata } from '@/lib/seo'

export const metadata: Metadata = buildPublicMetadata({
  title: 'Sign Up | Preptio',
  description:
    'Create your Preptio account. 4,000+ ICAP MCQs, mock tests, and analytics with one-time access.',
  path: '/signup',
})

export default function AuthSignupLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <>{children}</>
}
