"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { BriefcaseBusiness, CalendarClock, Check, CheckCircle2, ChevronDown, School, XCircle } from "lucide-react";
import { formatDateTime } from "@/lib/dayjs";
import { methodNames, taka } from "@/lib/billing-display";
import { TRACK_INFO, TRACKS, type Track } from "@/lib/tracks";
import { cn } from "@/lib/utils";
import { errorMessage } from "@/lib/user-error";
import { chooseTrack } from "@/server/actions/tracks";
import { PlanShop, shortDate, type BillingOverview } from "@/components/billing/plan-shop";

const statusStyle = {
  PENDING: { label: "অপেক্ষায়", className: "bg-amber-50 text-amber-800 ring-amber-100" },
  APPROVED: { label: "চালু হয়েছে", className: "bg-emerald-50 text-emerald-700 ring-emerald-100" },
  REJECTED: { label: "বাতিল", className: "bg-red-50 text-red-700 ring-red-100" },
} as const;

const ICONS = { ADMISSION: School, JOB: BriefcaseBusiness } as const;

/** What came back from the online payment page (?payment=…). */
const paymentNotes = {
  success: { icon: CheckCircle2, text: "Payment হয়েছে — plan চালু হয়ে গেছে।", className: "bg-emerald-50 text-emerald-800 ring-emerald-200" },
  pending: { icon: CalendarClock, text: "Payment যাচাই হচ্ছে। কয়েক মিনিটের মধ্যে plan চালু হবে; না হলে admin-কে জানান।", className: "bg-amber-50 text-amber-800 ring-amber-200" },
  failed: { icon: XCircle, text: "Payment হয়নি। আবার চেষ্টা করুন বা bKash/Nagad দিয়ে দিন।", className: "bg-red-50 text-red-700 ring-red-200" },
  cancelled: { icon: XCircle, text: "Payment বাতিল করেছেন — কোনো টাকা কাটা হয়নি।", className: "bg-slate-100 text-slate-700 ring-slate-200" },
} as const;

type TrackState = BillingOverview["tracks"][number];

/** One line about a track: open until when (paid or trial), ended, or not added. */
function trackStatus(state: TrackState) {
  if (state.paidUntil) return `Plan চালু · ${shortDate(new Date(state.paidUntil))} পর্যন্ত`;
  if (state.trialRunning && state.trialEndsAt) return `ফ্রি ট্রায়াল · ${shortDate(new Date(state.trialEndsAt))} পর্যন্ত`;
  if (state.chosen) return "মেয়াদ শেষ — plan নাও";
  return "যোগ করা হয়নি";
}

/**
 * The Plans page (owner, 2026-12-16): each track's state, a tab per track with its four plan cards
 * (a track not added yet can be added here with its free week), and past payments.
 */
export function BillingView({ overview, paymentResult, initialTrack }: { overview: BillingOverview; paymentResult?: keyof typeof paymentNotes; initialTrack?: Track }) {
  const router = useRouter();
  const { payments } = overview;
  const firstChosen = overview.tracks.find((item) => item.chosen)?.track;
  const [track, setTrack] = useState<Track>(initialTrack ?? firstChosen ?? "ADMISSION");
  const [busy, startTrial] = useTransition();
  const pending = payments.filter((payment) => payment.status === "PENDING").length;
  const note = paymentResult ? paymentNotes[paymentResult] : null;
  const state = overview.tracks.find((item) => item.track === track);

  const addTrack = () => startTrial(async () => {
    try {
      await chooseTrack(track);
      toast.success(`${TRACK_INFO[track].label} যোগ হলো — ফ্রি ট্রায়াল শুরু`);
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error, "যোগ করা গেল না।"));
    }
  });

  return <div className="space-y-3">
    {/* Each track: open until when. */}
    <section className="rounded-3xl bg-linear-to-br from-[#3f6ef3] via-[#5a87f8] to-[#8fa6fb] p-3.5 text-white shadow-[0_14px_32px_-18px_rgba(37,99,235,0.6)]">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-lg font-bold tracking-tight">আমার প্ল্যান</h1>
        {pending ? <span className="flex items-center gap-1 rounded-full bg-amber-300 px-2.5 py-0.5 text-[11px] font-bold text-amber-950"><CalendarClock className="size-3.5" /> {pending}টা যাচাইয়ে</span> : null}
      </div>
      {/* Two cards side by side, Admission and Job (owner, 2026-12-16); a running one has a green tick. */}
      <ul className="mt-2 grid grid-cols-2 gap-2">
        {overview.tracks.map((item) => {
          const Icon = ICONS[item.track];
          return <li key={item.track} className={cn("min-w-0 rounded-2xl px-2.5 py-2 ring-1", item.active ? "bg-white/20 ring-white/30" : "bg-white/10 ring-white/15")}>
            <div className="flex items-center gap-1.5">
              <Icon className="size-4 shrink-0" />
              <span className="min-w-0 flex-1 truncate text-[14px] font-bold">{TRACK_INFO[item.track].short}</span>
              {item.active ? <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white ring-2 ring-white/70" title="চলছে" aria-label="চলছে"><Check className="size-3.5" strokeWidth={3} /></span> : null}
            </div>
            <p className="mt-1 text-[11.5px] leading-snug text-white/90">{trackStatus(item)}</p>
          </li>;
        })}
      </ul>
    </section>

    {note ? <p className={cn("flex items-start gap-2 rounded-2xl px-3.5 py-2.5 text-[13px] ring-1", note.className)}><note.icon className="mt-0.5 size-4 shrink-0" /> {note.text}</p> : null}

    {/* Which track's plans */}
    <div role="tablist" aria-label="Track" className="grid grid-cols-2 gap-1 rounded-2xl bg-white p-1 shadow-[0_6px_24px_-12px_rgba(15,23,42,0.15)]">
      {TRACKS.map((item) => {
        const Icon = ICONS[item];
        return <button key={item} type="button" role="tab" aria-selected={track === item} onClick={() => setTrack(item)} className={cn("flex h-11 items-center justify-center gap-1.5 rounded-xl text-[14px] font-semibold transition", track === item ? "bg-linear-to-r from-[#3f6ef3] to-[#5a87f8] text-white shadow-[0_6px_14px_-8px_rgba(37,99,235,0.9)]" : "text-slate-600 hover:bg-slate-50")}>
          <Icon className="size-4" />{TRACK_INFO[item].label}
        </button>;
      })}
    </div>
    {state && !state.chosen ? <p className="rounded-2xl bg-blue-50 px-3.5 py-2.5 text-[13px] text-blue-900 ring-1 ring-blue-100">
      {TRACK_INFO[track].label} এখনো তোমার অ্যাকাউন্টে নেই। ফ্রি ট্রায়াল নিলে বা plan কিনলে এর মেনুগুলো সাইডবারে যোগ হবে।
    </p> : null}

    <PlanShop key={track} overview={overview} track={track} source="page" onTrial={state && !state.chosen ? addTrack : undefined} trialBusy={busy} />

    {payments.length ? <details className="group rounded-3xl bg-white px-3.5 py-2.5 shadow-[0_6px_24px_-12px_rgba(15,23,42,0.15)] [&_summary::-webkit-details-marker]:hidden">
      <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold">Payment history ({payments.length}) <ChevronDown className="size-4 text-slate-400 transition-transform group-open:rotate-180" /></summary>
      <ul className="mt-2 divide-y divide-slate-100">
        {payments.map((payment) => <li key={payment.id} className="flex items-center justify-between gap-2 py-2 text-[13px]">
          <div className="min-w-0">
            <p className="font-medium">{payment.packageName} <span className="tabular-nums text-slate-600">{taka(payment.amountBdt)}</span></p>
            <p className="text-xs text-slate-500">{payment.source === "gift" ? "🎁 উপহার" : payment.source === "credit" ? "🤝 রেফারের আয় দিয়ে" : <>{methodNames[payment.method]}{payment.method === "SSLCOMMERZ" ? null : <> · TrxID <span className="font-mono">{payment.transactionId}</span></>}</>} · {formatDateTime(payment.createdAt)}</p>
            {payment.adminNote && payment.method !== "SSLCOMMERZ" ? <p className="mt-0.5 text-xs text-slate-600">Admin: {payment.adminNote}</p> : null}
          </div>
          <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium ring-1", statusStyle[payment.status].className)}>{statusStyle[payment.status].label}</span>
        </li>)}
      </ul>
    </details> : null}
  </div>;
}
