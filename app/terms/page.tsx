'use client'

import React from 'react'
import { Navigation } from '@/components/navigation'
import { Footer } from '@/components/footer'

type LegalSection = {
    title: string
    paragraphs?: string[]
    bullets?: string[]
}

const sections: LegalSection[] = [
    {
        title: '1. Agreement to Terms',
        paragraphs: [
            `These Terms of Service constitute a legally binding agreement made between you, whether personally or on behalf of an entity ("you") and Preptio (preptio.com, "we," "us," or "our"), concerning your access to and use of our Website and Services.`,
            'By accessing, registering on, or purchasing access to the Website, you agree to be bound by these Terms of Service and our Privacy Policy.',
        ],
    },
    {
        title: '2. Intellectual Property Rights',
        paragraphs: [
            `Unless otherwise indicated, the Website is our proprietary property, and all source code, databases, functionality, software, website designs, UI/UX layouts, audio, video, text, original MCQs, explanations, mock exams, simulated financial statements, photographs, and graphics on the Website (collectively, the "Content"), as well as the trademarks, service marks, and logos contained therein (the "Marks"), are owned or controlled by us or licensed to us, and are protected by Pakistani and international copyright and trademark laws.`,
            'Provided you comply with these Terms and hold a valid account, we grant you a limited, single-user, non-exclusive, non-transferable, revocable license to access and use the Website and Content solely for your personal, non-commercial exam preparation.',
        ],
    },
    {
        title: '3. Paid Access, "Lifetime Access" & Refund Policy',
        paragraphs: [
            'Preptio operates as a paid platform offering one-time Lifetime Access for PKR 500 (or such other fee displayed on the Website at the time of purchase for new users).',
            'Payment Verification: Payments are made via supported methods (NayaPay, Easypaisa, or Bank Transfer). Access is activated only after manual verification and approval of your uploaded payment proof by our admin team. Submitting forged, edited, or fraudulent payment proofs will result in an immediate permanent ban.',
            `Definition of "Lifetime Access": "Lifetime Access" refers to the operational lifetime of the Preptio platform—for as long as Preptio continues to operate and offer the purchased tier of Services—and not the biological lifetime of the user. Preptio reserves the right to introduce new, separate premium add-ons or change pricing for future new users at any time.`,
            `Non-Refundable Fee: Once your account access is approved and activated, the PKR 500 payment is strictly non-refundable. Exceptions apply only in the case of verified duplicate payments or a verified technical failure on Preptio's end that prevents access activation.`,
        ],
    },
    {
        title: '4. User Representations',
        paragraphs: ['By using the Website, you represent and warrant that:'],
        bullets: [
            'All registration information you submit is true, accurate, current, and complete;',
            'You will maintain the accuracy of such information and promptly update it as necessary; and',
            'Your use of the Website will not violate any applicable law or regulation in Pakistan.',
        ],
    },
    {
        title: '5. User Registration & Communication',
        paragraphs: [
            'You may be required to register with the Website. You agree to keep your password confidential and will be responsible for all use of your account and password. We reserve the right to remove, reclaim, or change a username you select if we determine, in our sole discretion, that such username is inappropriate.',
            'By registering, you confirm that your student ID, institute, city, phone number, and other submitted details are true and accurate. If any submitted detail is false or misleading—including an incorrect student ID—your account may be permanently banned without a refund.',
            'You also agree that your phone number may be used for official Preptio communication channels, including study groups or announcement channels on WhatsApp.',
        ],
    },
    {
        title: '6. Prohibited Activities (Anti-Sharing & Anti-Scraping)',
        paragraphs: [
            'You may not access or use the Website for any purpose other than that for which we make it available. The Website may not be used in connection with any commercial endeavors except those specifically endorsed or approved by us. As a user, you agree NOT to:',
        ],
        bullets: [
            'Share or Resell Accounts: Share your login credentials, allow multiple individuals to use a single account, or rent, sell, or transfer your Preptio access to anyone else.',
            'Scrape or Copy Content: Systematically retrieve data or other Content from the Website to create or compile a collection, question bank, PDF, database, or directory—whether via automated bots, scripts, scrapers, spiders, or manual copying/screenshots for redistribution.',
            `Republish or Compete: Copy, distribute, sell, republish, or upload Preptio's MCQs, explanations, mock exams, or simulated financial statements to any other website, Telegram/WhatsApp group, YouTube channel, coaching academy, or study platform.`,
            'Reverse Engineer or Disrupt: Attempt to decompile, reverse engineer, bypass rate limits, disrupt servers, or interfere with the security features of the Website.',
        ],
    },
    {
        title: '7. Community Guidelines (preptio.com/community)',
        paragraphs: [
            `When posting or commenting in Preptio's community features, you agree not to share spam, abusive or defamatory content, promotional links for competing platforms, or copyrighted/pirated third-party coaching materials and PDFs. We reserve the right to edit or remove any community content at our sole discretion without notice.`,
        ],
    },
    {
        title: '8. Termination',
        paragraphs: [
            'These Terms of Service shall remain in full force and effect while you use the Website.',
            'WITHOUT LIMITING ANY OTHER PROVISION OF THESE TERMS OF SERVICE, WE RESERVE THE RIGHT TO, IN OUR SOLE DISCRETION AND WITHOUT NOTICE OR LIABILITY, SUSPEND, TERMINATE, OR DENY ACCESS TO AND USE OF THE WEBSITE TO ANY PERSON FOR ANY REASON, INCLUDING FOR BREACH OF THESE TERMS (SUCH AS ACCOUNT SHARING, SCRAPING, FAKE STUDENT IDs, OR FRAUDULENT PAYMENT PROOFS).',
            'If your account is terminated or suspended for violating these Terms, you are not entitled to any refund of the PKR 500 fee.',
        ],
    },
    {
        title: '9. Disclaimer & Limitation of Liability',
        paragraphs: [
            'Preptio is an independent exam-preparation platform and is not affiliated with, endorsed by, or sponsored by ICAP. While we strive for accuracy, all Content is provided "as is" for educational practice purposes. We do not guarantee specific exam results or uninterrupted, error-free availability of the Website.',
        ],
    },
    {
        title: '10. Governing Law & Jurisdiction',
        paragraphs: [
            'These Terms of Service and your use of the Website are governed by and construed in accordance with the laws of the Islamic Republic of Pakistan, applicable to agreements made and to be entirely performed within Pakistan, without regard to its conflict of law principles.',
            'Any legal disputes shall be subject to the exclusive jurisdiction of the competent courts in Karachi, Pakistan.',
        ],
    },
    {
        title: '11. Contact Us',
        paragraphs: [
            'If you have any questions regarding these Terms of Service or need to report a copyright or account issue, please contact us at support@preptio.com.',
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

export default function TermsPage() {
    return (
        <main className="min-h-screen bg-background-light">
            <Navigation />

            <div className="pt-28 pb-20">
                <div className="max-w-4xl mx-auto px-6">
                    <div className="bg-white rounded-3xl p-8 md:p-12 shadow-sm border border-border">
                        <h1 className="font-heading text-4xl font-black text-text-dark mb-2">Terms of Service</h1>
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
