-- Sub super admin (owner, 2026-12-16): staff who see the admin pages. Additive and idempotent.
ALTER TYPE "UserRole" ADD VALUE IF NOT EXISTS 'SUB_SUPER_ADMIN';
