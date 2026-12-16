import { cache } from "react";
import type { BankExam } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { PlanOffer } from "@/lib/pricing";
import { isAdminUser } from "@/server/roles";
import { trackAccess } from "@/server/tracks";
import { userError } from "@/lib/user-error";

/*
 * Server-only pricing and access helpers (docs/study-tracks-plan.md). Not a "use server" file: these
 * take a user id and must never be callable from the browser.
 */

/** Settings with the defaults as a fallback, so a missing row never breaks a page. Only `gatewayEnabled` is still used. */
export async function loadSettings() {
  return (await prisma.pricingSettings.findUnique({ where: { id: "default" } })) ?? { id: "default", systemPriceBdt: 0, allTracksDiscountPct: 0, gatewayEnabled: false, updatedAt: new Date(0) };
}

/** The plans on sale now, shortest first within each track. */
export async function loadPlans(): Promise<PlanOffer[]> {
  const rows = await prisma.trackPlan.findMany({ where: { active: true }, orderBy: [{ track: "asc" }, { sortOrder: "asc" }, { days: "asc" }] });
  return rows.map(({ id, track, days, label, priceBdt }) => ({ id, track, days, label, priceBdt }));
}

/** The server's plan for what the customer picked, or an error they can act on. */
export async function planForPurchase(planId: string) {
  const plan = await prisma.trackPlan.findFirst({ where: { id: planId, active: true } });
  if (!plan) throw userError("এই plan এখন বিক্রি হচ্ছে না। পাতাটা আবার খুলে বেছে নাও।");
  return plan;
}

/**
 * Which job exams' paid question-bank content the user may open: all of them for staff and while
 * the JOB track is open (trial or paid) — a track plan includes everything — otherwise none.
 * Kept in this shape for the bank's callers. Once per request.
 */
export const examAccess = cache(async (user: { id: string; email: string }): Promise<{ all: boolean; exams: Set<BankExam> }> => {
  if (await isAdminUser(user)) return { all: true, exams: new Set() };
  return { all: (await trackAccess(user.id)).JOB.active, exams: new Set() };
});

export async function canOpenExam(user: { id: string; email: string }, exam: BankExam) {
  const access = await examAccess(user);
  return access.all || access.exams.has(exam);
}
