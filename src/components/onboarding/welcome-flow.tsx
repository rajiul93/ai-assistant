"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, BriefcaseBusiness, GraduationCap, School } from "lucide-react";
import { SignOutButton } from "@/components/sign-out-button";
import { PlanShop, type BillingOverview } from "@/components/billing/plan-shop";
import { chooseTrack } from "@/server/actions/tracks";
import { TRACK_INFO, TRACKS, type Track } from "@/lib/tracks";
import { errorMessage } from "@/lib/user-error";
import { cn } from "@/lib/utils";

const ICONS = { ADMISSION: School, JOB: BriefcaseBusiness } as const;
const TONES = { ADMISSION: "from-violet-400 to-indigo-600", JOB: "from-teal-400 to-emerald-600" } as const;

/**
 * Two steps (owner, 2026-12-16): which track, then that track's four plan cards — the free week,
 * 1 / 3 / 6 months. The free week adds the track and opens the app; buying adds the track first
 * (with its trial, so the app is open while a payment waits) and pays right here.
 */
export function WelcomeFlow({ name, overview }: { name: string | null; overview: BillingOverview }) {
  const router = useRouter();
  const [track, setTrack] = useState<Track | null>(null);
  const [busy, startTransition] = useTransition();

  const enterApp = () => { router.replace("/dashboard"); router.refresh(); };
  const startTrial = () => {
    if (!track) return;
    startTransition(async () => {
      try {
        await chooseTrack(track);
        enterApp();
      } catch (error) {
        toast.error(errorMessage(error, "শুরু করা গেল না, আবার চেষ্টা করো।"));
      }
    });
  };

  return <div className="flex min-h-dvh flex-col bg-[#f3f3ef]">
    <header className="relative overflow-hidden bg-linear-to-br from-[#3f6ef3] via-[#5a87f8] to-[#8fa6fb] px-5 pb-16 pt-[calc(1.25rem+env(safe-area-inset-top))] text-white">
      <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 size-72 rounded-full bg-white/10 blur-3xl" />
      <div className={cn("relative mx-auto flex items-center justify-between", track ? "max-w-4xl" : "max-w-2xl")}>
        <span className="flex items-center gap-1 whitespace-nowrap text-2xl font-extrabold tracking-tight">Medhabi BD<GraduationCap className="size-5 -translate-y-1.5" strokeWidth={2.5} /></span>
        <SignOutButton compact />
      </div>
      <div className={cn("relative mx-auto mt-6", track ? "max-w-4xl" : "max-w-2xl")}>
        <h1 className="text-[clamp(22px,6vw,30px)] font-extrabold leading-tight">{name ? `স্বাগতম, ${name}!` : "স্বাগতম!"}</h1>
        <p className="mt-1.5 text-[15px] text-white/90">{track ? "একটা plan বেছে নাও — শুরুতে ৭ দিন একদম ফ্রি।" : "তুমি কীসের জন্য প্রস্তুতি নিচ্ছ?"}</p>
      </div>
    </header>

    <main className={cn("relative mx-auto -mt-10 w-full flex-1 px-4 pb-[calc(2rem+env(safe-area-inset-bottom))]", track ? "max-w-4xl" : "max-w-2xl")}>
      {!track
        ? <div className="grid gap-3 sm:grid-cols-2">
          {TRACKS.map((item) => {
            const Icon = ICONS[item];
            return <button key={item} type="button" onClick={() => setTrack(item)} className="group flex flex-col items-start gap-3 rounded-3xl bg-white p-5 text-left shadow-[0_14px_30px_-18px_rgba(15,23,42,0.45)] ring-1 ring-slate-200/70 transition hover:ring-2 hover:ring-blue-400 active:scale-[0.99]">
              <span className={cn("flex size-12 items-center justify-center rounded-2xl bg-linear-to-br text-white shadow-[0_8px_16px_-10px_rgba(15,23,42,0.6)]", TONES[item])}><Icon className="size-6" /></span>
              <span>
                <span className="block text-lg font-bold text-slate-900">{TRACK_INFO[item].label}</span>
                <span className="mt-1 block text-[13.5px] leading-relaxed text-slate-600">{TRACK_INFO[item].blurb}</span>
              </span>
              <span className="mt-auto text-sm font-semibold text-blue-700 group-hover:underline">এটা বেছে নাও →</span>
            </button>;
          })}
          <p className="text-center text-[13px] text-slate-500 sm:col-span-2">পরে চাইলে Plans পাতা থেকে অন্যটাও যোগ করতে পারবে।</p>
        </div>
        : <div className="space-y-3">
          <div className="flex items-center gap-3 rounded-3xl bg-white p-3 shadow-[0_14px_30px_-18px_rgba(15,23,42,0.45)] ring-1 ring-slate-200/70">
            <span className={cn("flex size-10 items-center justify-center rounded-xl bg-linear-to-br text-white", TONES[track])}>{(() => { const Icon = ICONS[track]; return <Icon className="size-5" />; })()}</span>
            <span className="min-w-0 flex-1 font-bold text-slate-900">{TRACK_INFO[track].label}</span>
            <button type="button" disabled={busy} onClick={() => setTrack(null)} className="flex items-center gap-1 rounded-full px-2.5 py-1 text-sm font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-50"><ArrowLeft className="size-4" />বদলাও</button>
          </div>
          <PlanShop
            key={track}
            overview={overview}
            track={track}
            source="welcome"
            onTrial={startTrial}
            trialBusy={busy}
            beforePay={() => chooseTrack(track).then(() => undefined)}
            onSubmitted={() => { toast.success("Payment জমা হয়েছে — approve হওয়া পর্যন্ত ফ্রি ট্রায়াল চলবে।"); enterApp(); }}
          />
          <p className="text-center text-[12.5px] text-slate-500">bKash, Nagad{overview.gateway ? " বা card" : ""}-এ দেওয়া যায়। Plan কিনলে তা ফ্রি সপ্তাহ শেষ হওয়ার পর থেকে শুরু হয়, কোনো দিন নষ্ট হয় না।</p>
        </div>}
    </main>
  </div>;
}
