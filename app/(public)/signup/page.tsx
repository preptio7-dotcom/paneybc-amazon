import type { Metadata } from 'next'
import AuthSignupPage from '../../auth/signup/page'
import { buildPublicMetadata } from '@/lib/seo'

export const metadata: Metadata = buildPublicMetadata({
  title: 'Sign Up | Preptio',
  description:
    'Create your Preptio account. 4,000+ ICAP MCQs, mock tests, and analytics with one-time access.',
  path: '/signup',
})

export default function SignupPage() {
  return <AuthSignupPage />
}
