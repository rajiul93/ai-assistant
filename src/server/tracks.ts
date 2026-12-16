import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { TRACKS, type Track } from "@/lib/tracks";
import { isAdminUser } from "@/server/roles";

/*
 * Study tracks and what each one is open for (docs/study-tracks-plan.md). Server-only: these take a
 * user id — never export them from a "use server" file.
 */

/** The user's track rows (which menus they have, and each trial), read fresh once per request. */
export const trackRows = cache((userId: string) =>
  prisma.userTrack.findMany({ where: { userId }, select: { track: true, trialEndsAt: true, createdAt: true }, orderBy: { createdAt: "asc" } }),
);

/** The tracks whose menus this user sees: staff see both; customers the ones they chose. */
export async function tracksOf(user: { id: string; email: string }, admin?: boolean): Promise<Track[]> {
  if (admin ?? await isAdminUser(user)) return [...TRACKS];
  return (await trackRows(user.id)).map((row) => row.track);
}

/** One track's state for a user: chosen or not, its trial, its paid days, and whether it is open now. */
export type TrackState = {
  track: Track;
  /** The user picked this track (its menu shows). */
  chosen: boolean;
  /** When the trial ends or ended; null = no trial was ever started for this track. */
  trialEndsAt: Date | null;
  trialRunning: boolean;
  /** The end of the paid days, back to back (also ones that start later); null = none left. */
  paidUntil: Date | null;
  /** Full access right now: a running trial or a paid period that has started. */
  active: boolean;
  /** Until when it stays open without buying more (latest of trial end and paid end). */
  openUntil: Date | null;
  /** When access last ended, for "your plan ended" (null if it never had any, or is open). */
  endedAt: Date | null;
};

/**
 * Each track's state, once per request. Paid periods come from approved payments (entitlements);
 * one from before track plans (no track) counts as JOB. A cancelled period ends at the cancel time.
 */
export const trackAccess = cache(async (userId: string): Promise<Record<Track, TrackState>> => {
  const [rows, entitlements] = await Promise.all([
    trackRows(userId),
    prisma.entitlement.findMany({ where: { userId }, select: { track: true, startsAt: true, endsAt: true } }),
  ]);
  const now = Date.now();
  const state = (track: Track): TrackState => {
    const row = rows.find((item) => item.track === track);
    const periods = entitlements.filter((item) => (item.track ?? "JOB") === track);
    const trialEndsAt = row?.trialEndsAt ?? null;
    const trialRunning = Boolean(trialEndsAt && trialEndsAt.getTime() > now);
    const future = periods.filter((item) => item.endsAt.getTime() > now);
    const paidUntil = future.length ? new Date(Math.max(...future.map((item) => item.endsAt.getTime()))) : null;
    const paidNow = future.some((item) => item.startsAt.getTime() <= now);
    const ends = [trialRunning ? trialEndsAt : null, paidUntil].filter((date): date is Date => Boolean(date));
    const openUntil = ends.length ? new Date(Math.max(...ends.map((date) => date.getTime()))) : null;
    const past = [trialEndsAt, ...periods.map((item) => item.endsAt)].filter((date): date is Date => Boolean(date) && date!.getTime() <= now);
    const active = trialRunning || paidNow;
    return {
      track, chosen: Boolean(row), trialEndsAt, trialRunning, paidUntil, active, openUntil,
      endedAt: active || !past.length ? null : new Date(Math.max(...past.map((date) => date.getTime()))),
    };
  };
  return { JOB: state("JOB"), ADMISSION: state("ADMISSION") };
});

/** Any track open right now (trial or paid): the paid features of the shared tools are open. */
export async function anyTrackActive(userId: string) {
  return Object.values(await trackAccess(userId)).some((item) => item.active);
}
