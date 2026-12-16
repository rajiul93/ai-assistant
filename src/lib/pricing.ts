import { TRACK_INFO, type Track } from "@/lib/tracks";

/**
 * Track plans (owner, 2026-12-16; docs/study-tracks-plan.md): per study track a free week, then
 * 1 / 3 / 6 months, everything included (AI too). Prices live in `TrackPlan`, set by the super
 * admin; only the server's price is ever charged. Pure, so the server, the pages and tests agree.
 */

/** One plan on sale, as the pages get it. */
export type PlanOffer = { id: string; track: Track; days: number; label: string; priceBdt: number };

/** The price spread over 30-day months, rounded to the taka. */
export const perMonth = (plan: Pick<PlanOffer, "days" | "priceBdt">) => Math.round((plan.priceBdt * 30) / plan.days);

/**
 * How much cheaper a longer plan is than buying the track's shortest plan again and again, in
 * whole percent (0 when it isn't cheaper, or for the shortest plan itself).
 */
export function savingPct(plan: Pick<PlanOffer, "days" | "priceBdt">, plans: Array<Pick<PlanOffer, "days" | "priceBdt">>) {
  const base = plans.reduce<Pick<PlanOffer, "days" | "priceBdt"> | null>((best, item) => (!best || item.days < best.days ? item : best), null);
  if (!base || base.days >= plan.days || !base.priceBdt) return 0;
  const full = (base.priceBdt * plan.days) / base.days;
  return Math.max(0, Math.round(((full - plan.priceBdt) / full) * 100));
}

/** The name kept on a payment and shown in lists: "অ্যাডমিশন · ৩ মাস". */
export const planName = (plan: Pick<PlanOffer, "track" | "label">) => `${TRACK_INFO[plan.track].short} · ${plan.label}`;
