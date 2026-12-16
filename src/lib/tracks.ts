/**
 * Study tracks (owner, 2026-12-16): Prep serves job-exam candidates and university-admission
 * candidates. Each track opens its own menu group; the tools are shared. Pure: usable on both sides.
 */
export type Track = "JOB" | "ADMISSION";

export const TRACKS: Track[] = ["ADMISSION", "JOB"];

/** Every new track starts with this many days of full access. */
export const TRIAL_DAYS = 7;

export const TRACK_INFO: Record<Track, { label: string; short: string; blurb: string }> = {
  ADMISSION: { label: "ভার্সিটি অ্যাডমিশন", short: "অ্যাডমিশন", blurb: "বিষয়ভিত্তিক পড়া (জিকে, বাংলা, ইংলিশ), বিগত সালের অ্যাডমিশন প্রশ্ন, মডেল টেস্ট" },
  JOB: { label: "চাকরির প্রস্তুতি", short: "চাকরি", blurb: "BCS, প্রাইমারি, ১১–২০ গ্রেডের প্রশ্ন ব্যাংক, জব সার্কুলার ও আবেদনের হিসাব" },
};

export const isTrack = (value: unknown): value is Track => value === "JOB" || value === "ADMISSION";

/** When a trial started now ends. */
export const trialEnd = (from: Date) => new Date(from.getTime() + TRIAL_DAYS * 24 * 60 * 60 * 1000);
