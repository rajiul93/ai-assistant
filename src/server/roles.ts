import type { UserRole } from "@prisma/client";
import { ALL_PERMISSIONS, type StaffPermission } from "@/lib/staff";
import { freshUserFlags } from "@/server/user-flags";

/** The one super admin. Fixed in code, so no database edit can create another. */
export const SUPER_ADMIN_EMAIL = "rajiulrayhan@gmail.com";

type WhoAmI = { id: string; email: string };

export function isSuperAdminEmail(email: string | null | undefined) {
  return Boolean(email) && email!.trim().toLowerCase() === SUPER_ADMIN_EMAIL;
}

/**
 * The user's role, read fresh from the database every time (not from the 5-minute session cache),
 * so a role change takes effect on the next request. A stored SUPER_ADMIN on any other email counts
 * only as ADMIN.
 */
export async function roleOf(user: WhoAmI): Promise<UserRole> {
  if (isSuperAdminEmail(user.email)) return "SUPER_ADMIN";
  const role = (await freshUserFlags(user.id))?.role ?? "USER";
  return role === "SUPER_ADMIN" ? "ADMIN" : role;
}

/** Any staff (admin, sub super admin, super admin): full app access without a plan, and voice. */
export async function isAdminUser(user: WhoAmI) {
  return (await roleOf(user)) !== "USER";
}

/**
 * What this user may do on the admin side, read fresh like the role (owner, 2026-12-16): the admin
 * pages belong to the super admin and the sub super admins only. A sub super admin gets every
 * admin page except Staff (only the super admin gives or takes roles); a plain ADMIN uses the app
 * with full access and edits the General bank (bank_general) but gets no admin pages; a USER nothing. `staffPermissions` is no longer read.
 */
export async function permissionsOf(user: WhoAmI): Promise<StaffPermission[]> {
  if (isSuperAdminEmail(user.email)) return [...ALL_PERMISSIONS];
  const role = (await freshUserFlags(user.id))?.role;
  // Admins (owner, 2026-12-20) add and edit the subject-wise study bank (General chapters) like the
  // super admin, but get no admin page. DATA_ENTRY (added the same day, by mistake) works the same.
  if (role === "ADMIN" || role === "DATA_ENTRY") return ["bank_general"];
  return role === "SUB_SUPER_ADMIN" ? ALL_PERMISSIONS.filter((id) => id !== "staff") : [];
}

/** True when the user may do this admin work (see src/lib/staff.ts). */
export async function can(user: WhoAmI, permission: StaffPermission) {
  return (await permissionsOf(user)).includes(permission);
}
