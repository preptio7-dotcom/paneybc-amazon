export const revalidate = 3600

import { Navigation } from '@/components/navigation'
import { HomeWrapper } from '@/components/home-wrapper'
import dynamicImport from 'next/dynamic'
import { Suspense } from 'react'
import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { resolveBlogFeatureVisibility } from '@/lib/blog-server-viewer'
import { canViewBlogFeature } from '@/lib/blog-visibility'

const LogoutToast = dynamicImport(
  () => import('@/components/logout-toast').then((module) => module.LogoutToast),
  { loading: () => null }
)

const HomepageContent = dynamicImport(
  () => import('@/components/homepage-content').then((module) => module.HomepageContent),
  { loading: () => null }
)

export async function generateMetadata() {
  let questionCount = 4000

  try {
    const count = await prisma.question.count()
    if (count > 0) {
      questionCount = count
    }
  } catch (e) {
    // fallback to hardcoded default
    questionCount = 4000
  }

  // Round down to nearest 500
  // for cleaner display
  // e.g. 4,243 becomes "4,000+"
  // e.g. 4,600 becomes "4,500+"
  const rounded = Math.floor(questionCount / 500) * 500

  const homeTitle = 'Preptio — Paid CA Foundation Exam Prep | PKR 500 One-Time Lifetime Access'
  const homeDescription = `Paid CA Foundation exam prep for ICAP students: ${rounded}+ ICAP-aligned MCQs, timed mock exams, and readiness tracking for a single PKR 500 one-time Lifetime Access fee. No monthly plans.`

  return {
    title: homeTitle,
    description: homeDescription,
    openGraph: {
      title: homeTitle,
      description: `Paid CA Foundation prep for ICAP students: ${rounded}+ ICAP-aligned MCQs, timed mock exams, and readiness tracking with PKR 500 one-time Lifetime Access.`,
      url: 'https://www.preptio.com',
      siteName: 'Preptio',
      images: [
        {
          url: 'https://www.preptio.com/og-image.png',
          width: 1200,
          height: 630,
          alt: 'Preptio — Paid CA Foundation Exam Prep | PKR 500 One-Time Lifetime Access',
        },
      ],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      site: '@PreptioOfficial',
      title: homeTitle,
      description: `Paid CA Foundation prep for ICAP students: ${rounded}+ ICAP-aligned MCQs and timed mock exams with PKR 500 one-time Lifetime Access.`,
      images: ['https://www.preptio.com/og-image.png'],
    },
    alternates: {
      canonical: 'https://www.preptio.com',
    },
  }
}

export default async function Home() {
  let blogEnabled = false
  try {
    blogEnabled = canViewBlogFeature(await resolveBlogFeatureVisibility(), null)
  } catch {
    blogEnabled = false
  }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': 'https://www.preptio.com/#website',
        url: 'https://www.preptio.com',
        name: 'Preptio',
        description: "Pakistan's paid CA Foundation exam preparation platform for ICAP students with PKR 500 one-time Lifetime Access",
        publisher: {
          '@id': 'https://www.preptio.com/#organization',
        },
        potentialAction: {
          '@type': 'SearchAction',
          target: 'https://www.preptio.com/blog?search={search_term_string}',
          'query-input': 'required name=search_term_string',
        },
      },
      {
        '@type': 'Organization',
        '@id': 'https://www.preptio.com/#organization',
        name: 'Preptio',
        url: 'https://www.preptio.com',
        logo: 'https://www.preptio.com/logo.png',
        description: "Pakistan's paid CA Foundation exam preparation platform built for ICAP students with PKR 500 one-time Lifetime Access",
        foundingDate: '2025',
        foundingLocation: 'Pakistan',
        contactPoint: {
          '@type': 'ContactPoint',
          contactType: 'customer support',
          email: 'support@preptio.com',
          availableLanguage: ['English', 'Urdu'],
        },
        sameAs: [
          'https://www.instagram.com/preptio.official',
          'https://x.com/PreptioOfficial',
          'https://www.linkedin.com/company/preptio',
          'https://www.facebook.com/share/p/1DNc73qUH9/',
        ],
      },
      {
        '@type': 'EducationalOrganization',
        name: 'Preptio',
        url: 'https://www.preptio.com',
        description: 'Paid CA Foundation MCQ practice platform for ICAP students in Pakistan with PKR 500 one-time Lifetime Access',
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: 'CA Foundation Exam Preparation',
          itemListElement: [
            {
              '@type': 'Offer',
              itemOffered: {
                '@type': 'Course',
                name: 'CA Foundation MCQ Practice',
                description: '4000+ ICAP-aligned MCQs for CA Foundation subjects',
                provider: {
                  '@type': 'Organization',
                  name: 'Preptio',
                },
                educationalLevel: 'CA Foundation',
                about: 'ICAP CA Foundation Exam',
                inLanguage: 'English',
                isAccessibleForFree: false,
                offers: {
                  '@type': 'Offer',
                  price: '500',
                  priceCurrency: 'PKR',
                  availability: 'https://schema.org/InStock',
                  url: 'https://www.preptio.com/pricing',
                  description: 'One-time Lifetime Access fee (no recurring charges)',
                },
                hasCourseInstance: [
                  {
                    '@type': 'CourseInstance',
                    name: 'FOA Practice',
                    courseMode: 'online',
                  },
                  {
                    '@type': 'CourseInstance',
                    name: 'BAE Mock Test',
                    courseMode: 'online',
                  },
                  {
                    '@type': 'CourseInstance',
                    name: 'QAFB Practice',
                    courseMode: 'online',
                  },
                ],
              },
            },
          ],
        },
      },
      {
        '@type': 'FAQPage',
        mainEntity: [
          {
            '@type': 'Question',
            name: 'What is Preptio?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: "Preptio is a CA Foundation exam preparation platform built for ICAP students. It offers 4,000+ ICAP-aligned MCQs, timed mock exams, custom quiz builder, and performance analytics with one-time access.",
            },
          },
          {
            '@type': 'Question',
            name: 'How much does Preptio cost?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Preptio is a paid platform: PKR 500 one-time payment for Lifetime Full Access. There are no monthly or yearly plans and no recurring charges. All features including mock tests and analytics are included.',
            },
          },
          {
            '@type': 'Question',
            name: 'Which CA subjects does Preptio cover?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Preptio covers all four CA Foundation subjects: FOA (Fundamentals of Accounting), BAEIVI (Business & Economic Insights Vol I), BAEIV2E (Business & Economic Insights Vol II), and QAFB (Quantitative Analysis for Business).',
            },
          },
          {
            '@type': 'Question',
            name: 'Is Preptio aligned with ICAP syllabus?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Yes, all questions on Preptio are aligned with the ICAP CA Foundation syllabus. The BAE Mock Test replicates the real ICAP combined paper format with accurate question distribution.',
            },
          },
          {
            '@type': 'Question',
            name: 'What is the best website to practice CA Foundation MCQs in Pakistan?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Preptio (preptio.com) is a leading platform to practice CA Foundation MCQs in Pakistan. It is built specifically for ICAP students with 4,000+ aligned questions, mock tests, and performance analytics.',
            },
          },
        ],
      },
    ],
  }

  return (
    <main className="w-full">
      <Navigation />
      <HomeWrapper>
        <Suspense fallback={null}>
          <LogoutToast />
        </Suspense>
        <HomepageContent blogEnabled={blogEnabled} />
        <section className="sr-only" aria-label="Preptio Platform Overview">
          <h2>CA Foundation Preparation Platform for ICAP Candidates</h2>
          <p>
            Preparing for CA examinations in Pakistan requires structured practice and consistent effort.
            Therefore, Preptio provides Pakistani students with unlimited access to thousands of syllabus-aligned
            multiple choice questions, complete mock exams, and instant performance analysis.
          </p>
          <p>
            Furthermore, students can practice specifically by subject to strengthen their weak areas.
            For example, you can prepare for <Link href="/subjects/FOA">Fundamentals of Accounting (FOA)</Link>,
            tackle quantitative problem sets in <Link href="/subjects/QAFB">Quantitative Analysis for Business (QAFB)</Link>,
            and test comprehensive concepts in Business and Economics Volumes I and II.
          </p>
          <p>
            In addition to timed mock tests, our platform tracks your daily practice streaks and accuracy metrics.
            Consequently, every candidate can evaluate their exam readiness before attempting the actual ICAP exam session.
            Explore our <Link href="/subjects">all CA subjects guide</Link>, read exam advice on our <Link href="/blog">student blog</Link>,
            or start your <Link href="/demo">practice session</Link> today.
          </p>
        </section>
      </HomeWrapper>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd),
        }}
      />
    </main>
  )
}
