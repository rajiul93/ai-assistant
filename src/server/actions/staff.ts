"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isSuperAdminEmail } from "@/server/roles";
import { userError } from "@/lib/user-error";

/**
 * Staff and their roles (owner, 2026-12-16). Only the super admin manages them:
 * - ADMIN: uses the app with full access (both tracks, AI, every exam) and adds/edits the
 *   subject-wise study bank (General chapters), but no admin pages;
 * - SUB_SUPER_ADMIN: also the admin pages (billing, affiliates, customers, question bank,
 *   vocabulary) — everything but this Staff page.
 * The super admin can't be changed, and nobody changes their own access here.
 */

const staffRole = z.enum(["ADMIN", "SUB_SUPER_ADMIN"]);
export type StaffRole = z.infer<typeof staffRole>;

async function requireSuperAdmin() {
  const me = await requireUser();
  if (!isSuperAdminEmail(me.email)) throw userError("Staff শুধু super admin ঠিক করতে পারেন।");
  return me;
}

async function editableTarget(userId: string, meId: string) {
  const target = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, email: true, role: true } });
  if (!target) throw userError("User পাওয়া যায়নি।");
  if (isSuperAdminEmail(target.email)) throw userError("Super admin-কে বদলানো যায় না।");
  if (target.id === meId) throw userError("নিজের access নিজে বদলানো যায় না।");
  return target;
}

/** Makes a signed-up user staff, found by exact email, with the chosen role. */
export async function addStaff(input: unknown) {
  const { email, role } = z.object({ email: z.string().trim().toLowerCase().email("ঠিক email দিন").max(200), role: staffRole }).parse(input);
  const me = await requireSuperAdmin();
  const user = await prisma.user.findFirst({ where: { email: { equals: email, mode: "insensitive" } }, select: { id: true } });
  if (!user) throw userError("এই email-এ কোনো account নেই — আগে তাকে একবার Medhabi BD-এ sign in করতে হবে।");
  const target = await editableTarget(user.id, me.id);
  await prisma.user.update({ where: { id: target.id }, data: { role } });
  revalidatePath("/", "layout");
}

/** Admin ⇄ sub super admin. */
export async function setStaffRole(input: unknown) {
  const { userId, role } = z.object({ userId: z.string().min(1).max(64), role: staffRole }).parse(input);
  const me = await requireSuperAdmin();
  const target = await editableTarget(userId, me.id);
  if (target.role === "USER") throw userError("ইনি staff নন।");
  await prisma.user.update({ where: { id: target.id }, data: { role } });
  revalidatePath("/", "layout");
}

/** Back to a normal user: no admin pages, and plans apply again. */
export async function removeStaff(input: unknown) {
  const { userId } = z.object({ userId: z.string().min(1).max(64) }).parse(input);
  const me = await requireSuperAdmin();
  const target = await editableTarget(userId, me.id);
  await prisma.user.update({ where: { id: target.id }, data: { role: "USER", staffPermissions: [] } });
  revalidatePath("/", "layout");
}
