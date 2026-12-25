import { AdmissionComingSoon } from "@/components/admission/coming-soon";

export const metadata = { title: "অ্যাডমিশন — Medhabi BD" };

/** Where the user applied for admission — the admission track's Jobs page (owner, 2026-12-16); empty for now. */
export default function Page() {
  return <AdmissionComingSoon title="অ্যাডমিশন" text="কোন কোন ভার্সিটিতে ভর্তির আবেদন করলে, তার হিসাব আর নোট এখানে রাখতে পারবে।" />;
}
