-- Remove the ambassador role and all ambassador referral infrastructure.

UPDATE "User"
SET "studentRole" = 'user'::"StudentRole"
WHERE "studentRole" = 'ambassador'::"StudentRole";

DELETE FROM "JoinUsRequest" WHERE "type" = 'ambassador';

DROP TABLE IF EXISTS "ReferralSignup";

ALTER TABLE "User"
  DROP COLUMN IF EXISTS "referralCode",
  DROP COLUMN IF EXISTS "referralLink";

-- Replace the enum without 'ambassador' (transaction-safe on PostgreSQL).
ALTER TYPE "StudentRole" RENAME TO "StudentRole_old";
CREATE TYPE "StudentRole" AS ENUM ('user', 'paid', 'unpaid');
ALTER TABLE "User" ALTER COLUMN "studentRole" DROP DEFAULT;
ALTER TABLE "User"
  ALTER COLUMN "studentRole" TYPE "StudentRole"
  USING ("studentRole"::text::"StudentRole");
ALTER TABLE "User" ALTER COLUMN "studentRole" SET DEFAULT 'unpaid';
DROP TYPE "StudentRole_old";
