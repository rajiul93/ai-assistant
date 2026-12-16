"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { trialEnd } from "@/lib/tracks";

const trackSchema = z.enum(["JOB", "ADMISSION"], { message: "অ্যাডমিশন বা চাকরি — একটা বেছে নাও" });

/**
 * Adds a track to the user's account with its one-week free trial (owner, 2026-12-16): picked on
 * /welcome after the first sign-in, or added later. Picking a track the user already has changes
 * nothing, so a trial can't be started twice (the unique key on userId + track backs this up when
 * two requests race). Choosing to buy a plan right away starts the trial too, so the user isn't
 * locked out while a bKash/Nagad payment waits for approval.
 */
export async function chooseTrack(input: unknown) {
  const user = await requireUser();
  const track = trackSchema.parse(input);
  const now = new Date();
  await prisma.userTrack.createMany({ data: [{ userId: user.id, track, trialEndsAt: trialEnd(now), createdAt: now }], skipDuplicates: true });
  revalidatePath("/", "layout");
  return { ok: true };
}
