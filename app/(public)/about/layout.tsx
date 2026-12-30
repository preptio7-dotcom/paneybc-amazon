import type { Metadata } from 'next'
import { buildPublicMetadata } from '@/lib/seo'

export const metadata: Metadata = buildPublicMetadata({
    title: 'About Preptio | CA Exam Prep Platform Pakistan',
    description:
        'Learn about Preptio - the paid CA Foundation exam prep platform for ICAP students in Pakistan. MCQ practice, mock exams and analytics with PKR 500 one-time Lifetime Access.',
    path: '/about',
})

export default function AboutLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return <>{children}</>
}
