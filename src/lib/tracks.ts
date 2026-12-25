/**
 * Study tracks (owner, 2026-12-16): Medhabi BD serves job-exam candidates and university-admission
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

/** A track as it appears in a page URL (?track=job), and back. */
export const trackParam = (track: Track) => track.toLowerCase();
export function trackFromParam(value: unknown): Track | null {
  const track = typeof value === "string" ? value.toUpperCase() : null;
  return isTrack(track) ? track : null;
}

/** The wanted track if the user has it, else their own (job first when they have both). */
export const pickTrack = (tracks: readonly Track[], wanted: Track | null | undefined): Track =>
  wanted && tracks.includes(wanted) ? wanted : tracks.includes("JOB") || !tracks.length ? "JOB" : tracks[0];

/** One Confusion page, filtered to a track by its URL. */
export const confusionHref = (track: Track) => `/confusions?track=${trackParam(track)}`;

/**
 * Whether a menu link is the open page: its path (or a sub-page of it) and, when the link has a
 * query, the same values in the URL — so Confusion lights up under one track only.
 */
export function isActiveHref(href: string, pathname: string, params: { get: (key: string) => string | null }) {
  const [path, query] = href.split("?");
  if (pathname !== path && !pathname.startsWith(`${path}/`)) return false;
  return [...new URLSearchParams(query)].every(([key, value]) => params.get(key) === value);
}
