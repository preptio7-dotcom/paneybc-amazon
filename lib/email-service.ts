import nodemailer from 'nodemailer'
import { buildCampaignEmailHtml } from '@/lib/email-shell'
import {
  buildSubscriptionApprovedUserEmailBody,
  buildSubscriptionRequestAdminEmailBody,
} from '@/lib/email-templates'

// Create transporter - using environment variables
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD || process.env.SMTP_PASS,
  },
})

export async function sendSubscriptionApprovedEmail(
  userEmail: string,
  userName: string,
  amountPkr?: number
) {
  const priceSuffix = amountPkr != null ? ` (PKR ${amountPkr.toLocaleString()})` : ''
  const planLabel = `One-time${priceSuffix}`
  const planDuration = 'Lifetime access'

  const dashboardUrl = `${(process.env.NEXT_PUBLIC_APP_URL || 'https://preptio.com').replace(/\/$/, '')}/dashboard`
  const htmlContent = buildCampaignEmailHtml(
    buildSubscriptionApprovedUserEmailBody({ userName, amountPkr, dashboardUrl }),
    { theme: 'dark' }
  )

  const textContent = `
Subscription Approved!

Hi ${userName},

Great news! Your subscription has been approved by our admin team.

Subscription Details:
Plan: ${planLabel}
Duration: ${planDuration}
Status: Active

Your full access has been activated. You can now use all Preptio practice tests and features.
Just refresh your page or log out and log back in to see the changes take effect.

Open your dashboard: ${dashboardUrl}

If you have any questions or need support, feel free to contact us.

© 2026 Preptio. All rights reserved.
  `

  try {
    const mailOptions = {
      from: process.env.SMTP_FROM || process.env.SMTP_USER || 'noreply@preptio.com',
      to: userEmail,
      subject: '🎉 Your Subscription Has Been Approved!',
      text: textContent,
      html: htmlContent,
    }

    console.log('[Email] Attempting to send approval email to:', userEmail)
    await transporter.sendMail(mailOptions)
    console.log('[Email] Approval email sent successfully to:', userEmail)
    return { success: true }
  } catch (error) {
    console.error('[Email] Failed to send subscription approval email:', {
      email: userEmail,
      error: String(error),
      message: error instanceof Error ? error.message : 'Unknown error',
    })
    // Don't throw - email failure shouldn't fail the subscription approval
    return { success: false, error: String(error) }
  }
}

export async function sendSubscriptionRejectedEmail(
  userEmail: string,
  userName: string,
  rejectionReason: string,
  amountPkr?: number
) {
  const priceSuffix = amountPkr != null ? ` (PKR ${amountPkr.toLocaleString()})` : ''
  const planLabel = `One-time${priceSuffix}`

  const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: linear-gradient(135deg, #f97316 0%, #ea580c 100%); padding: 20px; text-align: center; color: white; border-radius: 8px 8px 0 0;">
        <h1 style="margin: 0; font-size: 28px;">Subscription Request Update</h1>
      </div>
      
      <div style="background: #f9f9f9; padding: 30px; border: 1px solid #ddd; border-radius: 0 0 8px 8px;">
        <p style="font-size: 16px; color: #333; margin-bottom: 20px;">
          Hi <strong>${userName}</strong>,
        </p>
        
        <p style="font-size: 15px; color: #555; line-height: 1.6;">
          We've reviewed your subscription request for <strong>${planLabel}</strong>, and unfortunately it was not approved at this time.
        </p>

        <div style="background: white; border-left: 4px solid #f97316; padding: 20px; margin: 20px 0; border-radius: 4px;">
          <p style="margin: 0 0 10px 0; color: #888; font-size: 13px; text-transform: uppercase;">Reason for Rejection</p>
          <p style="margin: 0; color: #333; font-size: 14px; line-height: 1.6;">
            ${rejectionReason}
          </p>
        </div>

        <p style="font-size: 14px; color: #555; line-height: 1.6; margin-top: 20px;">
          If you have questions about this decision or would like to resubmit your request with corrections, please don't hesitate to reach out.
        </p>

        <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; text-align: center;">
          <p style="font-size: 12px; color: #999; margin: 0;">
            © 2026 Preptio. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  `

  const textContent = `
Subscription Request Update

Hi ${userName},

We've reviewed your subscription request for ${planLabel}, and unfortunately it was not approved at this time.

Reason for Rejection:
${rejectionReason}

If you have questions about this decision or would like to resubmit your request with corrections, please don't hesitate to reach out.

© 2026 Preptio. All rights reserved.
  `

  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER || 'noreply@preptio.com',
      to: userEmail,
      subject: 'Update on Your Subscription Request',
      text: textContent,
      html: htmlContent,
    })
    return { success: true }
  } catch (error) {
    console.error('Failed to send subscription rejection email:', error)
    return { success: false, error: String(error) }
  }
}

/**
 * Notifies the admin inbox (SMTP_USER) when a student submits a new
 * subscription request, so access can be approved quickly.
 */
export async function sendNewSubscriptionRequestEmail(params: {
  userName: string
  userEmail: string
  amountPkr: number
  paymentMethod: string
  paymentAccount?: string
  paymentDetails?: string
  requestId: string
  adminUrl: string
  recipients?: string[]
}) {
  const recipients = Array.from(
    new Set((params.recipients || []).map((email) => email.trim()).filter(Boolean))
  )
  if (recipients.length === 0 && process.env.SMTP_USER) {
    recipients.push(process.env.SMTP_USER)
  }
  if (recipients.length === 0) {
    console.warn('[Email] No admin recipients configured; skipping new-subscription notification')
    return { success: false, error: 'No admin recipients configured' }
  }
  const [primaryRecipient, ...bccRecipients] = recipients

  const amount = params.amountPkr.toLocaleString()
  const htmlContent = buildCampaignEmailHtml(
    buildSubscriptionRequestAdminEmailBody({
      userName: params.userName,
      userEmail: params.userEmail,
      amountPkr: params.amountPkr,
      paymentMethod: params.paymentMethod,
      paymentAccount: params.paymentAccount,
      paymentDetails: params.paymentDetails,
      requestId: params.requestId,
      adminUrl: params.adminUrl,
    }),
    { theme: 'dark' }
  )

  const textContent = `
New subscription request

Student: ${params.userName || 'Student'}
Email: ${params.userEmail || '—'}
Plan: Full Access (one-time)
Amount: PKR ${amount}
Payment method: ${params.paymentMethod || '—'}
Paid to: ${params.paymentAccount || '—'}
Reference / details: ${params.paymentDetails || '—'}
Request ID: ${params.requestId}

Open admin subscriptions: ${params.adminUrl}
  `

  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER || 'noreply@preptio.com',
      to: primaryRecipient,
      bcc: bccRecipients.length > 0 ? bccRecipients : undefined,
      subject: `🔔 New subscription request: ${params.userName || 'Student'} (PKR ${amount})`,
      text: textContent,
      html: htmlContent,
    })
    return { success: true }
  } catch (error) {
    console.error('Failed to send new-subscription admin email:', error)
    return { success: false, error: String(error) }
  }
}
