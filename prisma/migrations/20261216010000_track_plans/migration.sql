-- Track plans (owner, 2026-12-16): per study track 1 / 3 / 6 months, everything included.
-- Payments and entitlements remember the track. Additive and idempotent; old tier/exam tables stay.

ALTER TABLE "Payment" ADD COLUMN IF NOT EXISTS "track" "StudyTrack";
ALTER TABLE "Payment" ALTER COLUMN "planType" DROP NOT NULL;
ALTER TABLE "Entitlement" ADD COLUMN IF NOT EXISTS "track" "StudyTrack";

CREATE TABLE IF NOT EXISTS "TrackPlan" (
    "id" TEXT NOT NULL,
    "track" "StudyTrack" NOT NULL,
    "days" INTEGER NOT NULL,
    "label" TEXT NOT NULL,
    "priceBdt" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "TrackPlan_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "TrackPlan_track_days_key" ON "TrackPlan"("track", "days");

-- Starting prices — placeholders until the super admin sets real ones in Admin → Billing → Pricing.
INSERT INTO "TrackPlan" ("id", "track", "days", "label", "priceBdt", "sortOrder", "updatedAt") VALUES
  ('tp_admission_30',  'ADMISSION', 30,  '১ মাস', 299,  1, CURRENT_TIMESTAMP),
  ('tp_admission_90',  'ADMISSION', 90,  '৩ মাস', 799,  2, CURRENT_TIMESTAMP),
  ('tp_admission_180', 'ADMISSION', 180, '৬ মাস', 1499, 3, CURRENT_TIMESTAMP),
  ('tp_job_30',        'JOB',       30,  '১ মাস', 299,  1, CURRENT_TIMESTAMP),
  ('tp_job_90',        'JOB',       90,  '৩ মাস', 799,  2, CURRENT_TIMESTAMP),
  ('tp_job_180',       'JOB',       180, '৬ মাস', 1499, 3, CURRENT_TIMESTAMP)
ON CONFLICT ("track", "days") DO NOTHING;
