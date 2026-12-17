import { prisma } from "@/lib/prisma";

/**
 * Spots on the site whose link (and button text) staff set in Admin → Content management.
 * Add a spot here and it shows up on that page.
 */
export const CONTENT_SPOTS = [
  { key: "dashboard_plan_link", title: "Home — Today's Plan বাটন", hint: "Home-এর Today's Plan কার্ডে, Start Plan-এর উপরে। চাপলে লিংক নতুন ট্যাবে খোলে। লিংক খালি বা বন্ধ থাকলে বাটন দেখায় না।", defaultLabel: "লিংক খুলুন" },
] as const;

export type ContentKey = (typeof CONTENT_SPOTS)[number]["key"];
export type ContentLink = { label: string; url: string };

/** The link to show at a spot, or null when it is off or has no link. */
export async function contentLink(key: ContentKey): Promise<ContentLink | null> {
  const row = await prisma.siteContent.findUnique({ where: { key } });
  if (!row?.enabled || !row.url) return null;
  const spot = CONTENT_SPOTS.find((item) => item.key === key)!;
  return { label: row.label || spot.defaultLabel, url: row.url };
}
