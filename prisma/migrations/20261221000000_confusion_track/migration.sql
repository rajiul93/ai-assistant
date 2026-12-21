-- Each confusion belongs to one study track, so job and admission doubts are listed apart.
-- Additive and idempotent. Existing rows become JOB (the app was job-only before tracks), except
-- those of users who study only for admission. The backfill runs only when the column is new, so
-- running this again never moves an entry the user has filed since.

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = current_schema() AND table_name = 'Confusion' AND column_name = 'track'
  ) THEN
    ALTER TABLE "Confusion" ADD COLUMN "track" "StudyTrack" NOT NULL DEFAULT 'JOB';
    UPDATE "Confusion" c SET "track" = 'ADMISSION'
    WHERE EXISTS (SELECT 1 FROM "UserTrack" t WHERE t."userId" = c."userId" AND t."track" = 'ADMISSION')
      AND NOT EXISTS (SELECT 1 FROM "UserTrack" t WHERE t."userId" = c."userId" AND t."track" = 'JOB');
  END IF;
END $$;
