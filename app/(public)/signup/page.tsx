import type { Metadata } from 'next'
import AuthSignupPage from '../../auth/signup/page'
import { buildPublicMetadata } from '@/lib/seo'

export const metadata: Metadata = buildPublicMetadata({
  title: 'Sign Up | Preptio',
  description:
    'Create your Preptio account. Paid CA Foundation prep with 4,000+ ICAP MCQs, mock tests, and analytics for a single PKR 500 one-time Lifetime Access fee.',
  path: '/signup',
})

export default function SignupPage() {
  return <AuthSignupPage />
}
