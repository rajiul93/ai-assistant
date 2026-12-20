import { prisma } from "@/lib/prisma";
import { permissionsOf } from "@/server/roles";

type WhoAmI = { id: string; email: string };

/**
 * May this user change these bank questions? `question_bank` covers every question; `bank_general`
 * (admins, owner 2026-12-20) only questions filed in a General chapter, never a past-year set's.
 * Server-only (takes the user), so never export it from a "use server" file.
 */
export async function canEditBankQuestions(user: WhoAmI, questionIds: readonly string[]) {
  const permissions = await permissionsOf(user);
  if (permissions.includes("question_bank")) return true;
  if (!permissions.includes("bank_general") || !questionIds.length) return false;
  const inSets = await prisma.bankQuestion.count({ where: { id: { in: [...questionIds] }, chapterId: null } });
  return inSets === 0;
}

/** Either half of the bank: for staff tools that only work on General chapters. */
export async function canEditGeneralBank(user: WhoAmI) {
  const permissions = await permissionsOf(user);
  return permissions.includes("question_bank") || permissions.includes("bank_general");
}
