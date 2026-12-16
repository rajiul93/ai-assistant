-- Study tracks (job / admission) and each user's chosen tracks with their one-week trial.
-- Additive and idempotent. Existing users have no rows and are sent to /welcome to pick one.

DO $$ BEGIN
  CREATE TYPE "StudyTrack" AS ENUM ('JOB', 'ADMISSION');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "UserTrack" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "track" "StudyTrack" NOT NULL,
    "trialEndsAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "UserTrack_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "UserTrack_userId_track_key" ON "UserTrack"("userId", "track");

DO $$ BEGIN
  ALTER TABLE "UserTrack" ADD CONSTRAINT "UserTrack_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
