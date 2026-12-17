"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { userError } from "@/lib/user-error";
import { can } from "@/server/roles";
import { CONTENT_SPOTS } from "@/server/site-content";

async function requireContent() {
  const me = await requireUser();
  if (!(await can(me, "content"))) throw userError("Content management-এর অনুমতি নেই।");
  return me;
}

/** Every spot with what is saved for it (empty when nothing yet). */
export async function getSiteContent() {
  await requireContent();
  const rows = await prisma.siteContent.findMany();
  return CONTENT_SPOTS.map((spot) => {
    const row = rows.find((item) => item.key === spot.key);
    return { ...spot, label: row?.label ?? "", url: row?.url ?? "", enabled: row?.enabled ?? true, updatedAt: row?.updatedAt.toISOString() ?? null };
  });
}

const keys = CONTENT_SPOTS.map((spot) => spot.key) as [string, ...string[]];
const schema = z.object({
  key: z.enum(keys),
  label: z.string().trim().max(40, "বাটনের লেখা ৪০ অক্ষরের মধ্যে রাখুন।"),
  // Only http(s): the link opens from a button everyone sees, so no javascript: or other schemes.
  url: z.string().trim().max(1000, "লিংক অনেক বড়।").refine((value) => value === "" || /^https?:\/\/\S+$/i.test(value), "লিংক https:// দিয়ে শুরু হতে হবে।"),
  enabled: z.boolean(),
});

export async function saveSiteContent(input: unknown) {
  await requireContent();
  const { key, ...data } = schema.parse(input);
  await prisma.siteContent.upsert({ where: { key }, create: { key, ...data }, update: data });
  revalidatePath("/admin/content");
  revalidatePath("/dashboard");
}
