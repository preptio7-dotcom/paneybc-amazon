export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

const MIGRATE_TOKEN = 'preptio-partner-migrate-7f3c9a2e41b8'

const STATEMENTS: string[] = [
  `ALTER TYPE "UserRole" ADD VALUE IF NOT EXISTS 'influencer'`,
  `DO $$ BEGIN CREATE TYPE "InfluencerStatus" AS ENUM ('pending_verification', 'pending_approval', 'active', 'banned'); EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `DO $$ BEGIN CREATE TYPE "WithdrawalStatus" AS ENUM ('pending', 'paid', 'rejected'); EXCEPTION WHEN duplicate_object THEN NULL; END $$`,

  `CREATE TABLE IF NOT EXISTS "pricing_plans" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "base_price_pkr" INTEGER NOT NULL,
    "global_discount_pkr" INTEGER NOT NULL,
    "global_commission_pkr" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "pricing_plans_pkey" PRIMARY KEY ("id")
  )`,
  `ALTER TABLE "pricing_plans" ADD COLUMN IF NOT EXISTS "id" TEXT`,
  `ALTER TABLE "pricing_plans" ADD COLUMN IF NOT EXISTS "name" TEXT`,
  `ALTER TABLE "pricing_plans" ADD COLUMN IF NOT EXISTS "base_price_pkr" INTEGER`,
  `ALTER TABLE "pricing_plans" ADD COLUMN IF NOT EXISTS "global_discount_pkr" INTEGER`,
  `ALTER TABLE "pricing_plans" ADD COLUMN IF NOT EXISTS "global_commission_pkr" INTEGER`,
  `ALTER TABLE "pricing_plans" ADD COLUMN IF NOT EXISTS "is_active" BOOLEAN NOT NULL DEFAULT true`,
  `ALTER TABLE "pricing_plans" ADD COLUMN IF NOT EXISTS "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP`,
  `ALTER TABLE "pricing_plans" ADD COLUMN IF NOT EXISTS "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP`,

  `CREATE TABLE IF NOT EXISTS "program_config" (
    "id" TEXT NOT NULL,
    "min_withdrawal_pkr" INTEGER NOT NULL DEFAULT 50,
    "inactivity_days" INTEGER NOT NULL DEFAULT 90,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "program_config_pkey" PRIMARY KEY ("id")
  )`,
  `ALTER TABLE "program_config" ADD COLUMN IF NOT EXISTS "min_withdrawal_pkr" INTEGER NOT NULL DEFAULT 50`,
  `ALTER TABLE "program_config" ADD COLUMN IF NOT EXISTS "inactivity_days" INTEGER NOT NULL DEFAULT 90`,
  `ALTER TABLE "program_config" ADD COLUMN IF NOT EXISTS "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP`,

  `CREATE TABLE IF NOT EXISTS "influencer_profiles" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "whatsapp_number" TEXT NOT NULL,
    "social_platforms" JSONB NOT NULL,
    "social_handles" JSONB,
    "verification_token" TEXT,
    "verification_expires" TIMESTAMP(3),
    "email_verified_at" TIMESTAMP(3),
    "agreement_accepted_at" TIMESTAMP(3) NOT NULL,
    "status" "InfluencerStatus" NOT NULL DEFAULT 'pending_verification',
    "referral_code" TEXT,
    "payment_method" TEXT NOT NULL,
    "account_title" TEXT NOT NULL,
    "account_number_or_id" TEXT NOT NULL,
    "forfeited_balance_pkr" INTEGER NOT NULL DEFAULT 0,
    "last_conversion_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "influencer_profiles_pkey" PRIMARY KEY ("id")
  )`,
  `ALTER TABLE "influencer_profiles" ADD COLUMN IF NOT EXISTS "user_id" TEXT`,
  `ALTER TABLE "influencer_profiles" ADD COLUMN IF NOT EXISTS "whatsapp_number" TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE "influencer_profiles" ADD COLUMN IF NOT EXISTS "social_platforms" JSONB NOT NULL DEFAULT '[]'::jsonb`,
  `ALTER TABLE "influencer_profiles" ADD COLUMN IF NOT EXISTS "social_handles" JSONB`,
  `ALTER TABLE "influencer_profiles" ADD COLUMN IF NOT EXISTS "verification_token" TEXT`,
  `ALTER TABLE "influencer_profiles" ADD COLUMN IF NOT EXISTS "verification_expires" TIMESTAMP(3)`,
  `ALTER TABLE "influencer_profiles" ADD COLUMN IF NOT EXISTS "email_verified_at" TIMESTAMP(3)`,
  `ALTER TABLE "influencer_profiles" ADD COLUMN IF NOT EXISTS "agreement_accepted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP`,
  `ALTER TABLE "influencer_profiles" ADD COLUMN IF NOT EXISTS "status" "InfluencerStatus" NOT NULL DEFAULT 'pending_verification'`,
  `ALTER TABLE "influencer_profiles" ADD COLUMN IF NOT EXISTS "referral_code" TEXT`,
  `ALTER TABLE "influencer_profiles" ADD COLUMN IF NOT EXISTS "payment_method" TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE "influencer_profiles" ADD COLUMN IF NOT EXISTS "account_title" TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE "influencer_profiles" ADD COLUMN IF NOT EXISTS "account_number_or_id" TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE "influencer_profiles" ADD COLUMN IF NOT EXISTS "forfeited_balance_pkr" INTEGER NOT NULL DEFAULT 0`,
  `ALTER TABLE "influencer_profiles" ADD COLUMN IF NOT EXISTS "last_conversion_at" TIMESTAMP(3)`,
  `ALTER TABLE "influencer_profiles" ADD COLUMN IF NOT EXISTS "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP`,
  `ALTER TABLE "influencer_profiles" ADD COLUMN IF NOT EXISTS "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP`,

  `CREATE UNIQUE INDEX IF NOT EXISTS "influencer_profiles_user_id_key" ON "influencer_profiles"("user_id")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "influencer_profiles_referral_code_key" ON "influencer_profiles"("referral_code")`,
  `CREATE INDEX IF NOT EXISTS "influencer_profiles_status_created_at_idx" ON "influencer_profiles"("status", "created_at")`,
  `DO $$ BEGIN ALTER TABLE "influencer_profiles" ADD CONSTRAINT "influencer_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$`,

  `ALTER TABLE "subscription_requests" ADD COLUMN IF NOT EXISTS "referral_code" TEXT`,
  `ALTER TABLE "subscription_requests" ADD COLUMN IF NOT EXISTS "influencer_id" TEXT`,
  `ALTER TABLE "subscription_requests" ADD COLUMN IF NOT EXISTS "pricing_plan_id" TEXT`,
  `ALTER TABLE "subscription_requests" ADD COLUMN IF NOT EXISTS "discount_applied_pkr" INTEGER NOT NULL DEFAULT 0`,
  `CREATE INDEX IF NOT EXISTS "subscription_requests_influencer_id_idx" ON "subscription_requests"("influencer_id")`,
  `DO $$ BEGIN ALTER TABLE "subscription_requests" ADD CONSTRAINT "subscription_requests_influencer_id_fkey" FOREIGN KEY ("influencer_id") REFERENCES "influencer_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `DO $$ BEGIN ALTER TABLE "subscription_requests" ADD CONSTRAINT "subscription_requests_pricing_plan_id_fkey" FOREIGN KEY ("pricing_plan_id") REFERENCES "pricing_plans"("id") ON DELETE SET NULL ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$`,

  `CREATE TABLE IF NOT EXISTS "referral_transactions" (
    "id" TEXT NOT NULL,
    "influencer_id" TEXT NOT NULL,
    "student_id" TEXT NOT NULL,
    "subscription_request_id" TEXT,
    "plan_id" TEXT NOT NULL,
    "discount_applied_pkr" INTEGER NOT NULL,
    "commission_earned_pkr" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "referral_transactions_pkey" PRIMARY KEY ("id")
  )`,
  `ALTER TABLE "referral_transactions" ADD COLUMN IF NOT EXISTS "influencer_id" TEXT`,
  `ALTER TABLE "referral_transactions" ADD COLUMN IF NOT EXISTS "student_id" TEXT`,
  `ALTER TABLE "referral_transactions" ADD COLUMN IF NOT EXISTS "subscription_request_id" TEXT`,
  `ALTER TABLE "referral_transactions" ADD COLUMN IF NOT EXISTS "plan_id" TEXT`,
  `ALTER TABLE "referral_transactions" ADD COLUMN IF NOT EXISTS "discount_applied_pkr" INTEGER NOT NULL DEFAULT 0`,
  `ALTER TABLE "referral_transactions" ADD COLUMN IF NOT EXISTS "commission_earned_pkr" INTEGER NOT NULL DEFAULT 0`,
  `ALTER TABLE "referral_transactions" ADD COLUMN IF NOT EXISTS "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "referral_transactions_student_id_key" ON "referral_transactions"("student_id")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "referral_transactions_subscription_request_id_key" ON "referral_transactions"("subscription_request_id")`,
  `CREATE INDEX IF NOT EXISTS "referral_transactions_influencer_id_created_at_idx" ON "referral_transactions"("influencer_id", "created_at")`,
  `DO $$ BEGIN ALTER TABLE "referral_transactions" ADD CONSTRAINT "referral_transactions_influencer_id_fkey" FOREIGN KEY ("influencer_id") REFERENCES "influencer_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `DO $$ BEGIN ALTER TABLE "referral_transactions" ADD CONSTRAINT "referral_transactions_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `DO $$ BEGIN ALTER TABLE "referral_transactions" ADD CONSTRAINT "referral_transactions_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "pricing_plans"("id") ON DELETE RESTRICT ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `DO $$ BEGIN ALTER TABLE "referral_transactions" ADD CONSTRAINT "referral_transactions_subscription_request_id_fkey" FOREIGN KEY ("subscription_request_id") REFERENCES "subscription_requests"("id") ON DELETE SET NULL ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$`,

  `CREATE TABLE IF NOT EXISTS "withdrawal_requests" (
    "id" TEXT NOT NULL,
    "influencer_id" TEXT NOT NULL,
    "amount_pkr" INTEGER NOT NULL,
    "payment_method_snapshot" TEXT NOT NULL,
    "account_snapshot" TEXT NOT NULL,
    "status" "WithdrawalStatus" NOT NULL DEFAULT 'pending',
    "rejection_reason" TEXT,
    "processed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "withdrawal_requests_pkey" PRIMARY KEY ("id")
  )`,
  `ALTER TABLE "withdrawal_requests" ADD COLUMN IF NOT EXISTS "influencer_id" TEXT`,
  `ALTER TABLE "withdrawal_requests" ADD COLUMN IF NOT EXISTS "amount_pkr" INTEGER NOT NULL DEFAULT 0`,
  `ALTER TABLE "withdrawal_requests" ADD COLUMN IF NOT EXISTS "payment_method_snapshot" TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE "withdrawal_requests" ADD COLUMN IF NOT EXISTS "account_snapshot" TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE "withdrawal_requests" ADD COLUMN IF NOT EXISTS "status" "WithdrawalStatus" NOT NULL DEFAULT 'pending'`,
  `ALTER TABLE "withdrawal_requests" ADD COLUMN IF NOT EXISTS "rejection_reason" TEXT`,
  `ALTER TABLE "withdrawal_requests" ADD COLUMN IF NOT EXISTS "processed_at" TIMESTAMP(3)`,
  `ALTER TABLE "withdrawal_requests" ADD COLUMN IF NOT EXISTS "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP`,
  `CREATE INDEX IF NOT EXISTS "withdrawal_requests_influencer_id_status_idx" ON "withdrawal_requests"("influencer_id", "status")`,
  `CREATE INDEX IF NOT EXISTS "withdrawal_requests_status_created_at_idx" ON "withdrawal_requests"("status", "created_at")`,
  `DO $$ BEGIN ALTER TABLE "withdrawal_requests" ADD CONSTRAINT "withdrawal_requests_influencer_id_fkey" FOREIGN KEY ("influencer_id") REFERENCES "influencer_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$`,

  `CREATE TABLE IF NOT EXISTS "partner_announcements" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "partner_announcements_pkey" PRIMARY KEY ("id")
  )`,
  `ALTER TABLE "partner_announcements" ADD COLUMN IF NOT EXISTS "title" TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE "partner_announcements" ADD COLUMN IF NOT EXISTS "message" TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE "partner_announcements" ADD COLUMN IF NOT EXISTS "is_active" BOOLEAN NOT NULL DEFAULT true`,
  `ALTER TABLE "partner_announcements" ADD COLUMN IF NOT EXISTS "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP`,

  `INSERT INTO "program_config" ("id", "min_withdrawal_pkr", "inactivity_days", "updated_at")
   VALUES ('default', 50, 90, CURRENT_TIMESTAMP)
   ON CONFLICT ("id") DO NOTHING`,
  `INSERT INTO "pricing_plans" ("id", "name", "base_price_pkr", "global_discount_pkr", "global_commission_pkr", "is_active", "created_at", "updated_at")
   SELECT 'prc-lifetime', 'PRC Lifetime',
     COALESCE((SELECT NULLIF(value, '')::integer FROM settings WHERE key = 'onetime_price_pkr'), 500),
     150, 100, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
   WHERE NOT EXISTS (SELECT 1 FROM "pricing_plans" WHERE "name" = 'PRC Lifetime')`,
]

export async function POST(request: NextRequest) {
  if (request.headers.get('x-migrate-token') !== MIGRATE_TOKEN) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  const applied: string[] = []
  const failed: Array<{ index: number; error: string }> = []
  for (let i = 0; i < STATEMENTS.length; i++) {
    try {
      await prisma.$executeRawUnsafe(STATEMENTS[i])
      applied.push(String(i))
    } catch (error: any) {
      failed.push({ index: i, error: String(error?.message || error).slice(0, 300) })
    }
  }
  let snapshot: any = null
  try {
    snapshot = await prisma.$queryRawUnsafe(`
      SELECT
        (SELECT string_agg(enumlabel, ',' ORDER BY enumsortorder) FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid WHERE t.typname = 'UserRole') AS user_roles,
        (SELECT count(*)::int FROM information_schema.tables WHERE table_name IN ('pricing_plans','program_config','influencer_profiles','referral_transactions','withdrawal_requests','partner_announcements')) AS partner_tables,
        (SELECT count(*)::int FROM "pricing_plans") AS plans,
        (SELECT count(*)::int FROM "program_config") AS configs
    `)
  } catch (error: any) {
    snapshot = { error: String(error?.message || error) }
  }
  return NextResponse.json({ applied: applied.length, failed, snapshot })
}
