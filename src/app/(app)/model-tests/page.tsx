import { AdmissionComingSoon } from "@/components/admission/coming-soon";

export const metadata = { title: "মডেল টেস্ট — Medhabi BD" };

/** The job track's model tests: an empty page for now (owner, 2026-12-17: the plan comes later). */
export default function Page() {
  return <AdmissionComingSoon title="মডেল টেস্ট" text="চাকরির পরীক্ষার মতো সময় ধরে মডেল টেস্ট এখানে আসবে।" />;
}
