-- Track when a partner last changed payout details (editable at most once per 24 hours).
ALTER TABLE "influencer_profiles"
  ADD COLUMN IF NOT EXISTS "payout_details_updated_at" TIMESTAMP(3);

UPDATE "influencer_profiles"
  SET "payout_details_updated_at" = COALESCE("updated_at", "created_at")
  WHERE "payout_details_updated_at" IS NULL;
