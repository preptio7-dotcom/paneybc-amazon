-- Separate partner/influencer accounts from student User accounts.
-- Partner signup must never create a student account or grant student/paywall access.

CREATE TABLE IF NOT EXISTS "influencer_accounts" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "influencer_accounts_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "influencer_accounts_email_key" ON "influencer_accounts"("email");

ALTER TABLE "influencer_profiles" ADD COLUMN IF NOT EXISTS "influencer_id" TEXT;

-- Preserve any existing influencer accounts created by the earlier shared-User implementation.
INSERT INTO "influencer_accounts" ("id", "email", "password", "name", "created_at", "updated_at")
SELECT u."id", u."email", u."password", u."name", u."createdAt", u."updatedAt"
FROM "User" u
WHERE u."role" = 'influencer'
ON CONFLICT ("id") DO NOTHING;

UPDATE "influencer_profiles" p
SET "influencer_id" = p."user_id"
WHERE p."influencer_id" IS NULL;

ALTER TABLE "influencer_profiles" DROP CONSTRAINT IF EXISTS "influencer_profiles_user_id_fkey";
DROP INDEX IF EXISTS "influencer_profiles_user_id_key";
ALTER TABLE "influencer_profiles" DROP COLUMN IF EXISTS "user_id";

ALTER TABLE "influencer_profiles" ALTER COLUMN "influencer_id" SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "influencer_profiles_influencer_id_key" ON "influencer_profiles"("influencer_id");

ALTER TABLE "influencer_profiles"
  ADD CONSTRAINT "influencer_profiles_influencer_id_fkey"
  FOREIGN KEY ("influencer_id") REFERENCES "influencer_accounts"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

-- Remove legacy partner rows from the student account table now that they are preserved above.
DELETE FROM "User" WHERE "role" = 'influencer';
