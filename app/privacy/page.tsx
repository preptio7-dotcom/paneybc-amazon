'use client'

import React from 'react'
import { Navigation } from '@/components/navigation'
import { Footer } from '@/components/footer'

type LegalSection = {
    title: string
    paragraphs?: string[]
    bullets?: string[]
    after?: string[]
}

const sections: LegalSection[] = [
    {
        title: '1. Introduction',
        paragraphs: [
            'Welcome to Preptio (preptio.com). We are committed to protecting your personal information and your right to privacy. If you have any questions or concerns about this Privacy Policy, or our practices regarding your personal information, please contact us at support@preptio.com.',
        ],
    },
    {
        title: '2. Information We Collect',
        paragraphs: [
            'We collect personal information that you voluntarily provide to us when you register on the Website, purchase lifetime access, participate in community discussions, or contact us.',
        ],
        bullets: [
            'Personal Data: Name, email address, encrypted password, and avatar selection.',
            'Performance Data: Quiz results, mock exam attempts, practice history, and progress tracking.',
            'Community Data: Posts, comments, discussions, and any content you voluntarily share on preptio.com/community.',
            'Communication Data: Messages and inquiries sent via our contact forms or support email.',
            'Payment & Access Data: One-time access status, purchase history, payment method type (NayaPay, Easypaisa, Bank Transfer), transaction reference details, and payment proof screenshots uploaded for verification.',
            'Technical & Security Data (Automatically Collected): IP address, device/browser type, operating system, login timestamps, and session activity logs used to maintain platform security and prevent unauthorized account sharing or automated scraping.',
        ],
    },
    {
        title: '3. How We Use Your Information',
        paragraphs: [
            'We process your personal information for legitimate business purposes, to fulfill our contract with you, with your consent, and to comply with legal obligations:',
        ],
        bullets: [
            'To facilitate account creation, authentication, and the login process.',
            'To provide you with our exam-practice Services, simulated financial statements, and progress tracking.',
            'To process and manually verify your payment proof for Lifetime Access (Rs. 500 one-time fee) and approve or reject access requests.',
            'To communicate access status updates, approvals, rejections, and important administrative notices via email.',
            'To moderate community discussions and enforce our Terms of Service.',
            "To detect and prevent fraud, account sharing, automated scraping, or unauthorized copying/redistribution of Preptio's content.",
            'To respond to user inquiries and provide customer support.',
        ],
    },
    {
        title: '4. Data Security & Retention',
        paragraphs: [
            'We have implemented appropriate technical and organizational security measures designed to protect the security of any personal information we process. However, no electronic transmission over the Internet or information storage technology can be guaranteed to be 100% secure.',
            'Retention: We retain your personal information only for as long as your account remains active or as necessary to provide you with the Services, comply with legal obligations, resolve payment disputes, and enforce our agreements. Payment proofs stored for verification may be retained for record-keeping and audit purposes.',
        ],
    },
    {
        title: '5. Payment & Lifetime Access Processing',
        paragraphs: [
            "When you purchase Preptio's one-time Lifetime Access (Rs. 500), we collect payment proof to verify your transaction. This information is used solely for payment verification, access approval, and record-keeping.",
        ],
        bullets: [
            'Payment Proof Storage: Payment proofs are uploaded to our secure cloud storage (Cloudflare R2) and are accessible only to authorized administrators for verification and dispute resolution.',
            'Access Status: Your account status (pending, approved, rejected, or suspended/terminated) is tracked in our system to manage platform access.',
            'Payment Methods: We currently support NayaPay, Easypaisa, and Bank Transfer. We do not collect or store bank account passwords, card PINs, or mobile wallet credentials; payment proofs serve strictly as transaction verification.',
            'Admin Review: Our admin team manually verifies payment proofs and notifies you of approval or rejection via email.',
            'One-Time Payment & Account Deactivation: Lifetime Access is a one-time, non-refundable payment (subject to the exceptions outlined in our Terms of Service). You may request to deactivate or delete your account at any time by contacting support@preptio.com; however, deleting your account permanently revokes your Lifetime Access without a refund.',
        ],
    },
    {
        title: '6. Your Privacy Rights',
        paragraphs: ['Depending on applicable data protection laws, you may have the right to:'],
        bullets: [
            'Request access to and obtain a copy of your personal information;',
            'Request correction (rectification) or deletion (erasure) of your personal information;',
            'Restrict the processing of your personal information; and',
            'Request data portability, where applicable.',
        ],
        after: [
            'To exercise any of these rights, please email support@preptio.com or contact us on WhatsApp +92 323 9513175. Please note that we may retain minimal records required for fraud prevention, legal compliance, or enforcing a previous account ban.',
        ],
    },
    {
        title: '7. Updates to This Policy',
        paragraphs: [
            'We may update this Privacy Policy from time to time. The updated version will be indicated by an updated "Last Revised" date at the top of this page, and the updated version will be effective as soon as it is accessible.',
        ],
    },
]

function LegalText({ text }: { text: string }) {
    const match = text.match(/^([A-Z][A-Za-z0-9 &/()'-]{1,50}):\s/)
    if (match) {
        return (
            <>
                <strong>{match[1]}:</strong> {text.slice(match[0].length)}
            </>
        )
    }
    return <>{text}</>
}

export default function PrivacyPage() {
    return (
        <main className="min-h-screen bg-background-light">
            <Navigation />

            <div className="pt-28 pb-20">
                <div className="max-w-4xl mx-auto px-6">
                    <div className="bg-white rounded-3xl p-8 md:p-12 shadow-sm border border-border">
                        <h1 className="font-heading text-4xl font-black text-text-dark mb-2">Privacy Policy</h1>
                        <p className="text-sm font-medium text-text-light mb-8">Last Revised: December 17, 2026</p>

                        <div className="prose prose-slate max-w-none space-y-8 text-text-light leading-relaxed">
                            {sections.map((section) => (
                                <section key={section.title}>
                                    <h2 className="text-xl font-bold text-text-dark mb-4">{section.title}</h2>

                                    {section.paragraphs?.map((paragraph, index) => (
                                        <p key={`paragraph-${index}`} className="mb-3">
                                            <LegalText text={paragraph} />
                                        </p>
                                    ))}

                                    {section.bullets && (
                                        <ul className="list-disc pl-6 space-y-2">
                                            {section.bullets.map((bullet, index) => (
                                                <li key={`bullet-${index}`}>
                                                    <LegalText text={bullet} />
                                                </li>
                                            ))}
                                        </ul>
                                    )}

                                    {section.after?.map((paragraph, index) => (
                                        <p key={`after-${index}`} className="mt-3">
                                            <LegalText text={paragraph} />
                                        </p>
                                    ))}
                                </section>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            <Footer />
        </main>
    )
}
