import { Hourglass } from "lucide-react";

/**
 * The admission pages before their content is built (owner, 2026-12-16: menus first, content
 * later — see docs/study-tracks-plan.md).
 */
export function AdmissionComingSoon({ title, text }: { title: string; text: string }) {
  return <div className="mx-auto max-w-2xl">
    <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
    <div className="mt-4 flex flex-col items-center gap-3 rounded-3xl bg-white px-6 py-12 text-center ring-1 ring-slate-200/70">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-600"><Hourglass className="size-7" /></span>
      <p className="text-lg font-bold text-slate-900">শীঘ্রই আসছে</p>
      <p className="max-w-md text-[14px] leading-relaxed text-slate-600">{text}</p>
    </div>
  </div>;
}
