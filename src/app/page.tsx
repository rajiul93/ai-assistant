import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LandingPage, type LandingPricing } from "@/components/landing/landing-page";
import { getCurrentUser } from "@/lib/auth";
import { TRACK_INFO, TRACKS } from "@/lib/tracks";
import { loadPlans, loadSettings } from "@/server/pricing";
import { gatewayConfigured } from "@/server/sslcommerz";

export const metadata: Metadata = {
  title: "Medhabi BD — চাকরি ও অ্যাডমিশনের প্রস্তুতি, AI দিয়ে",
  description: "ভার্সিটি অ্যাডমিশন আর BCS, প্রাইমারি ও ১১–২০ গ্রেডের প্রস্তুতি এক অ্যাপে: প্রশ্ন ব্যাংক, MCQ ও শর্ট প্রশ্নের পরীক্ষা, task ও study timer, নোট, ভিডিও ক্লাস, বন্ধুদের সাথে গ্রুপ। প্রথম ৭ দিন ফ্রি।",
};

/** Each track's plan prices, one column per plan length; the page still shows without them if the database is unreachable. */
async function trackPricing(): Promise<LandingPricing | null> {
  try {
    const [plans, settings] = await Promise.all([loadPlans(), loadSettings()]);
    const lengths = [...new Map(plans.map((plan) => [plan.days, plan.label])).entries()].sort((a, b) => a[0] - b[0]);
    if (!plans.length) return null;
    const rows = TRACKS.map((track) => ({
      name: TRACK_INFO[track].label,
      all: false,
      prices: lengths.map(([days]) => plans.find((plan) => plan.track === track && plan.days === days)?.priceBdt ?? 0),
    }));
    return { durationLabel: "Plan", discountPct: 0, tiers: lengths.map(([, label]) => label), rows, from: Math.min(...plans.map((plan) => plan.priceBdt)), online: settings.gatewayEnabled && gatewayConfigured() };
  } catch {
    return null;
  }
}

/** The public landing page. Signed-in users go straight to their dashboard (the proxy does this first). */
export default async function HomePage() {
  if (await getCurrentUser()) redirect("/dashboard");
  return <LandingPage pricing={await trackPricing()} />;
}
