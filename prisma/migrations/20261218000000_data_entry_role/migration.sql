-- Data entry role (owner, 2026-12-20): staff who add subject-wise study content only. Additive and idempotent.
ALTER TYPE "UserRole" ADD VALUE IF NOT EXISTS 'DATA_ENTRY';
