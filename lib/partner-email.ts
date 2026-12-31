import nodemailer from 'nodemailer'
import { buildCampaignEmailHtml } from '@/lib/email-shell'

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD || process.env.SMTP_PASS,
  },
})

const FONT = "'Segoe UI', Arial, sans-serif"
const TEXT = '#cbd5e1'
const SOFT = '#94a3b8'
const ACCENT = '#4ade80'
const CARD = '#121b2d'
const BORDER = '#23314b'

function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function row(label: string, value: string) {
  return `<tr><td style="padding:9px 0;border-bottom:1px solid ${BORDER};font-family:${FONT};font-size:14px;color:${SOFT};width:42%;">${esc(label)}</td><td style="padding:9px 0;border-bottom:1px solid ${BORDER};font-family:${FONT};font-size:14px;color:#f8fafc;font-weight:600;">${value}</td></tr>`
}

function hero(icon: string, title: string, subtitle: string) {
  return `<div style="text-align:center;padding:12px 0 22px;">
    <div style="font-size:36px;line-height:1;margin-bottom:10px;">${icon}</div>
    <h1 style="margin:0 0 8px;font-family:${FONT};font-size:24px;color:#f8fafc;">${esc(title)}</h1>
    <p style="margin:0;font-family:${FONT};font-size:14px;line-height:1.5;color:${SOFT};">${esc(subtitle)}</p>
  </div>`
}

function cta(url: string, label: string) {
  return `<div style="text-align:center;margin:24px 0 8px;">
    <a href="${esc(url)}" style="display:inline-block;background:${ACCENT};color:#052e16;text-decoration:none;font-family:${FONT};font-size:15px;font-weight:700;padding:13px 26px;border-radius:10px;">${esc(label)}</a>
  </div>`
}

function table(rows: string) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 18px;background:${CARD};border:1px solid ${BORDER};border-radius:14px;"><tr><td style="padding:6px 16px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}</table></td></tr></table>`
}

const SUPPORT_FROM = 'Preptio <support@preptio.com>'
const SUPPORT_REPLY_TO = 'support@preptio.com'

async function send(to: string | string[], subject: string, body: string, text: string) {
  if (!process.env.SMTP_USER) {
    return { success: false, error: 'SMTP_USER not configured' }
  }
  try {
    await transporter.sendMail({
      from: SUPPORT_FROM,
      replyTo: SUPPORT_REPLY_TO,
      to,
      subject,
      html: buildCampaignEmailHtml(body, { theme: 'dark' }),
      text,
    })
    return { success: true }
  } catch (error: any) {
    console.error('Partner email failed:', error?.message || error)
    return { success: false, error: error?.message || 'Email failed' }
  }
}

export async function sendPartnerVerificationEmail(params: {
  email: string
  name: string
  verifyUrl: string
}) {
  const body = `${hero('✉️', 'Verify your partner email', 'One quick step before admin review.')}
<p style="margin:0 0 16px;font-family:${FONT};font-size:15px;line-height:1.65;color:${TEXT};">Hi ${esc(params.name)},</p>
<p style="margin:0 0 18px;font-family:${FONT};font-size:15px;line-height:1.65;color:${SOFT};">Thanks for applying to Earn with Preptio. Confirm your email address so our admin team can review your application.</p>
${cta(params.verifyUrl, 'Verify Email →')}
<p style="margin:16px 0 0;font-family:${FONT};font-size:12px;color:${SOFT};">This link expires in 48 hours. If you did not apply, you can ignore this email.</p>`

  return send(
    params.email,
    'Verify your Earn with Preptio application',
    body,
    `Hi ${params.name},\n\nVerify your partner email to continue your Earn with Preptio application:\n${params.verifyUrl}\n\nThis link expires in 48 hours.`
  )
}

export async function sendPartnerApprovalEmail(params: {
  email: string
  name: string
  referralCode: string
  dashboardUrl: string
}) {
  const body = `${hero('🎉', 'You are approved!', 'Your Earn with Preptio partner account is active.')}
<p style="margin:0 0 16px;font-family:${FONT};font-size:15px;line-height:1.65;color:${TEXT};">Hi ${esc(params.name)},</p>
<p style="margin:0 0 18px;font-family:${FONT};font-size:15px;line-height:1.65;color:${SOFT};">Admin has authorized your account. Share your unique referral code with your audience to earn a fixed cash commission for every verified paid student.</p>
${table(row('Your referral code', `<span style="color:${ACCENT};letter-spacing:1px;">${esc(params.referralCode || 'Assigned by admin')}</span>`))}
${cta(params.dashboardUrl, 'Open Partner Dashboard →')}`

  return send(
    params.email,
    'Your Earn with Preptio partner account is active',
    body,
    `Hi ${params.name},\n\nYour partner account is active. Referral code: ${params.referralCode}\nDashboard: ${params.dashboardUrl}`
  )
}

export async function sendPartnerWithdrawalRequestAdminEmail(params: {
  influencerName: string
  influencerEmail: string
  whatsappNumber: string
  amountPkr: number
  paymentMethod: string
  accountSnapshot: string
  availableBalancePkr: number
  requestId: string
  adminUrl: string
  recipients: string[]
}) {
  const body = `${hero('💸', 'New partner withdrawal request', 'An approved influencer requested a payout.')}
<p style="margin:0 0 18px;font-family:${FONT};font-size:15px;line-height:1.65;color:${SOFT};">Review the request and mark it as Paid or Reject it (rejected funds return to the partner's Available Balance).</p>
${table(
    row('Influencer', esc(params.influencerName)) +
      row('Email', esc(params.influencerEmail)) +
      row('WhatsApp', esc(params.whatsappNumber)) +
      row('Requested amount', `<span style="color:${ACCENT};">PKR ${params.amountPkr.toLocaleString()}</span>`) +
      row('Available balance', `PKR ${params.availableBalancePkr.toLocaleString()}`) +
      row('Payment method', esc(params.paymentMethod)) +
      row('Account / IBAN', esc(params.accountSnapshot)) +
      row('Request ID', esc(params.requestId))
  )}
${cta(params.adminUrl, 'Review Payout Queue →')}`

  const recipients = Array.from(new Set([process.env.SMTP_USER, ...params.recipients].filter(Boolean) as string[]))
  return send(
    recipients,
    `Partner withdrawal request: PKR ${params.amountPkr.toLocaleString()} — ${params.influencerName}`,
    body,
    `New partner withdrawal request\nInfluencer: ${params.influencerName} (${params.influencerEmail})\nWhatsApp: ${params.whatsappNumber}\nAmount: PKR ${params.amountPkr}\nMethod: ${params.paymentMethod}\nAccount: ${params.accountSnapshot}\nReview: ${params.adminUrl}`
  )
}

export async function sendPartnerWithdrawalStatusEmail(params: {
  email: string
  name: string
  amountPkr: number
  status: 'paid' | 'rejected'
  reason?: string
  dashboardUrl: string
}) {
  const isPaid = params.status === 'paid'
  const body = `${hero(isPaid ? '✅' : '↩️', isPaid ? 'Payout sent' : 'Withdrawal rejected', `Your PKR ${params.amountPkr.toLocaleString()} withdrawal request was ${params.status}.`)}
<p style="margin:0 0 16px;font-family:${FONT};font-size:15px;line-height:1.65;color:${TEXT};">Hi ${esc(params.name)},</p>
<p style="margin:0 0 18px;font-family:${FONT};font-size:15px;line-height:1.65;color:${SOFT};">${
    isPaid
      ? 'Your payout has been marked as paid by admin. Thank you for promoting Preptio.'
      : `Your withdrawal request was rejected${params.reason ? `: ${esc(params.reason)}` : '.'} The funds have been returned to your Available Balance.`
  }</p>
${cta(params.dashboardUrl, 'Open Partner Dashboard →')}`

  return send(
    params.email,
    isPaid ? 'Your Preptio partner payout was sent' : 'Your Preptio withdrawal request was rejected',
    body,
    `Hi ${params.name},\n\nYour PKR ${params.amountPkr} withdrawal request was ${params.status}.${params.reason ? ` Reason: ${params.reason}` : ''}\n${params.dashboardUrl}`
  )
}

export async function sendPartnerBroadcastEmail(params: {
  email: string
  name: string
  title: string
  message: string
  dashboardUrl: string
}) {
  const body = `${hero('📣', params.title, 'Earn with Preptio program update')}
<p style="margin:0 0 16px;font-family:${FONT};font-size:15px;line-height:1.65;color:${TEXT};">Hi ${esc(params.name)},</p>
<p style="margin:0 0 20px;font-family:${FONT};font-size:15px;line-height:1.65;color:${SOFT};">${esc(params.message)}</p>
${cta(params.dashboardUrl, 'View Dashboard →')}`

  return send(
    params.email,
    `Earn with Preptio: ${params.title}`,
    body,
    `Hi ${params.name},\n\n${params.title}\n${params.message}\n\n${params.dashboardUrl}`
  )
}
