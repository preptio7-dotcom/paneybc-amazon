-- Earn with Preptio: Partner Program schema
-- Plan-based pricing, influencer profiles, referral transactions, withdrawals, announcements.

ALTER TYPE "UserRole" ADD VALUE IF NOT EXISTS 'influencer';

CREATE TYPE "InfluencerStatus" AS ENUM ('pending_verification', 'pending_approval', 'active', 'banned');
CREATE TYPE "WithdrawalStatus" AS ENUM ('pending', 'paid', 'rejected');

CREATE TABLE "pricing_plans" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "base_price_pkr" INTEGER NOT NULL,
    "global_discount_pkr" INTEGER NOT NULL,
    "global_commission_pkr" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "pricing_plans_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "pricing_plans_name_key" ON "pricing_plans"("name");

CREATE TABLE "program_config" (
    "id" TEXT NOT NULL,
    "min_withdrawal_pkr" INTEGER NOT NULL DEFAULT 50,
    "inactivity_days" INTEGER NOT NULL DEFAULT 90,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "program_config_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "influencer_profiles" (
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
);

CREATE UNIQUE INDEX "influencer_profiles_user_id_key" ON "influencer_profiles"("user_id");
CREATE UNIQUE INDEX "influencer_profiles_referral_code_key" ON "influencer_profiles"("referral_code");
CREATE INDEX "influencer_profiles_status_created_at_idx" ON "influencer_profiles"("status", "created_at");

ALTER TABLE "influencer_profiles" ADD CONSTRAINT "influencer_profiles_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "subscription_requests"
    ADD COLUMN "referral_code" TEXT,
    ADD COLUMN "influencer_id" TEXT,
    ADD COLUMN "pricing_plan_id" TEXT,
    ADD COLUMN "discount_applied_pkr" INTEGER NOT NULL DEFAULT 0;

CREATE INDEX "subscription_requests_influencer_id_idx" ON "subscription_requests"("influencer_id");

ALTER TABLE "subscription_requests" ADD CONSTRAINT "subscription_requests_influencer_id_fkey"
    FOREIGN KEY ("influencer_id") REFERENCES "influencer_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "subscription_requests" ADD CONSTRAINT "subscription_requests_pricing_plan_id_fkey"
    FOREIGN KEY ("pricing_plan_id") REFERENCES "pricing_plans"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "referral_transactions" (
    "id" TEXT NOT NULL,
    "influencer_id" TEXT NOT NULL,
    "student_id" TEXT NOT NULL,
    "subscription_request_id" TEXT,
    "plan_id" TEXT NOT NULL,
    "discount_applied_pkr" INTEGER NOT NULL,
    "commission_earned_pkr" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "referral_transactions_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "referral_transactions_student_id_key" ON "referral_transactions"("student_id");
CREATE UNIQUE INDEX "referral_transactions_subscription_request_id_key" ON "referral_transactions"("subscription_request_id");
CREATE INDEX "referral_transactions_influencer_id_created_at_idx" ON "referral_transactions"("influencer_id", "created_at");

ALTER TABLE "referral_transactions" ADD CONSTRAINT "referral_transactions_influencer_id_fkey"
    FOREIGN KEY ("influencer_id") REFERENCES "influencer_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "referral_transactions" ADD CONSTRAINT "referral_transactions_student_id_fkey"
    FOREIGN KEY ("student_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "referral_transactions" ADD CONSTRAINT "referral_transactions_plan_id_fkey"
    FOREIGN KEY ("plan_id") REFERENCES "pricing_plans"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "referral_transactions" ADD CONSTRAINT "referral_transactions_subscription_request_id_fkey"
    FOREIGN KEY ("subscription_request_id") REFERENCES "subscription_requests"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "withdrawal_requests" (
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
);

CREATE INDEX "withdrawal_requests_influencer_id_status_idx" ON "withdrawal_requests"("influencer_id", "status");
CREATE INDEX "withdrawal_requests_status_created_at_idx" ON "withdrawal_requests"("status", "created_at");

ALTER TABLE "withdrawal_requests" ADD CONSTRAINT "withdrawal_requests_influencer_id_fkey"
    FOREIGN KEY ("influencer_id") REFERENCES "influencer_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "partner_announcements" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "partner_announcements_pkey" PRIMARY KEY ("id")
);

-- Seed initial configuration from the live paywall price (one-time PKR 500 at launch).
INSERT INTO "program_config" ("id", "min_withdrawal_pkr", "inactivity_days", "updated_at")
VALUES ('default', 50, 90, CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;

INSERT INTO "pricing_plans" ("id", "name", "base_price_pkr", "global_discount_pkr", "global_commission_pkr", "is_active", "created_at", "updated_at")
SELECT
    'prc-lifetime',
    'PRC Lifetime',
    COALESCE((SELECT NULLIF(value, '')::integer FROM settings WHERE key = 'onetime_price_pkr'), 500),
    150,
    100,
    true,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM "pricing_plans" WHERE "name" = 'PRC Lifetime');
