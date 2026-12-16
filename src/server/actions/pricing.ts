"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { roleOf } from "@/server/roles";
import { userError } from "@/lib/user-error";

/**
 * The super admin's price controls (docs/study-tracks-plan.md): each track's 1 / 3 / 6-month price
 * and the online-payment switch. Every action checks the role on the server (read fresh from the
 * database), and every input schema is strict. New prices apply to new payments only; each payment
 * keeps the price it was made at.
 */

async function requireSuperAdmin() {
  const user = await requireUser();
  if ((await roleOf(user)) !== "SUPER_ADMIN") throw userError("শুধু super admin দাম বদলাতে পারেন।");
  return user;
}

const done = () => revalidatePath("/", "layout");

/** Everything the pricing panel shows, plans turned off included. */
export async function getPricingAdmin() {
  await requireSuperAdmin();
  const [settings, plans] = await Promise.all([
    prisma.pricingSettings.findUnique({ where: { id: "default" }, select: { gatewayEnabled: true } }),
    prisma.trackPlan.findMany({ orderBy: [{ track: "asc" }, { sortOrder: "asc" }, { days: "asc" }] }),
  ]);
  return { gatewayEnabled: settings?.gatewayEnabled ?? false, plans: plans.map(({ id, track, days, label, priceBdt, active }) => ({ id, track, days, label, priceBdt, active })) };
}

export async function saveGateway(input: unknown) {
  await requireSuperAdmin();
  const { gatewayEnabled } = z.object({ gatewayEnabled: z.boolean() }).strict().parse(input);
  await prisma.pricingSettings.upsert({ where: { id: "default" }, update: { gatewayEnabled }, create: { id: "default", systemPriceBdt: 0, allTracksDiscountPct: 0, gatewayEnabled } });
  done();
}

/** One plan's price, name and on/off. Its length stays: a different length is a different plan. */
export async function saveTrackPlan(input: unknown) {
  await requireSuperAdmin();
  const { id, ...data } = z.object({
    id: z.string().min(1).max(64),
    label: z.string().trim().min(1, "নাম দিন").max(30),
    priceBdt: z.coerce.number().int().min(1, "দাম ১ টাকার বেশি হতে হবে").max(1_000_000),
    active: z.boolean(),
  }).strict().parse(input);
  const moved = await prisma.trackPlan.updateMany({ where: { id }, data });
  if (!moved.count) throw userError("এই plan পাওয়া যায়নি।");
  done();
}
