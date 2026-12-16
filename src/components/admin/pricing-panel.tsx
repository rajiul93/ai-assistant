"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil } from "lucide-react";
import { toast } from "sonner";
import { taka } from "@/lib/billing-display";
import { perMonth, savingPct } from "@/lib/pricing";
import { TRACK_INFO, TRACKS, TRIAL_DAYS } from "@/lib/tracks";
import { banglaNumber } from "@/lib/bangla-numbers";
import { cn } from "@/lib/utils";
import { saveGateway, saveTrackPlan, type getPricingAdmin } from "@/server/actions/pricing";
import { errorMessage } from "@/lib/user-error";

export type PricingAdmin = Awaited<ReturnType<typeof getPricingAdmin>>;
type Plan = PricingAdmin["plans"][number];

const card = "rounded-3xl bg-white px-3.5 py-3 shadow-[0_6px_24px_-12px_rgba(15,23,42,0.15)] sm:px-5 sm:py-4";
const input = "h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-sm tabular-nums outline-none focus:border-blue-300";

function useSave() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = (action: () => Promise<unknown>, success: string, after?: () => void) => start(async () => {
    try { await action(); toast.success(success); after?.(); router.refresh(); } catch (error) { toast.error(errorMessage(error, "সেভ করা গেল না।")); }
  });
  return { pending, run };
}

/** One plan as a line (length, price, per month, saving); ✎ opens its form in place. */
function PlanRow({ plan, plans }: { plan: Plan; plans: Plan[] }) {
  const { pending, run } = useSave();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ label: plan.label, priceBdt: String(plan.priceBdt), active: plan.active });
  const saving = savingPct(plan, plans.filter((item) => item.active));

  if (editing) return <li className="-mx-1.5 my-1 space-y-2 rounded-2xl bg-slate-50 p-2.5 ring-1 ring-blue-100">
    <div className="grid grid-cols-2 gap-2">
      <label className="min-w-0 space-y-0.5"><span className="block text-[11px] font-medium text-slate-500">নাম ({banglaNumber(plan.days)} দিন)</span><input value={form.label} onChange={(event) => setForm({ ...form, label: event.target.value })} className={input} /></label>
      <label className="min-w-0 space-y-0.5"><span className="block text-[11px] font-medium text-slate-500">দাম (৳)</span><input inputMode="numeric" value={form.priceBdt} onChange={(event) => setForm({ ...form, priceBdt: event.target.value.replace(/\D/g, "") })} className={input} /></label>
    </div>
    <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={form.active} onChange={(event) => setForm({ ...form, active: event.target.checked })} className="size-4 accent-blue-600" /> বিক্রি চালু</label>
    <div className="flex justify-end gap-2">
      <button type="button" onClick={() => setEditing(false)} className="h-9 rounded-full px-4 text-sm font-medium text-slate-600 hover:bg-slate-200">বাতিল</button>
      <button type="button" disabled={pending} onClick={() => run(() => saveTrackPlan({ id: plan.id, label: form.label, priceBdt: Number(form.priceBdt), active: form.active }), `${TRACK_INFO[plan.track].short} · ${form.label} সেভ হলো`, () => setEditing(false))} className="h-9 rounded-full bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-40">সেভ</button>
    </div>
  </li>;

  return <li className="flex items-center gap-2 py-2">
    <div className={cn("min-w-0 flex-1", !plan.active && "opacity-50")}>
      <p className="truncate text-sm font-semibold text-slate-900">{plan.label} <span className="font-bold tabular-nums">{taka(plan.priceBdt)}</span></p>
      <p className="truncate text-[12px] text-slate-500">মাসে {taka(perMonth(plan))}{saving ? ` · ${banglaNumber(saving)}% সাশ্রয়` : ""}</p>
    </div>
    {!plan.active ? <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10.5px] font-medium text-slate-500">বন্ধ</span> : null}
    <button type="button" onClick={() => setEditing(true)} aria-label="বদলান" className="flex size-9 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900"><Pencil className="size-4" /></button>
  </li>;
}

/**
 * The super admin's prices (docs/study-tracks-plan.md): per track a free week (fixed) and the
 * 1 / 3 / 6-month plans, everything included; plus whether customers see online payment.
 */
export function PricingPanel({ data, gatewayConfigured }: { data: PricingAdmin; gatewayConfigured: boolean }) {
  const { pending, run } = useSave();
  return <div className="space-y-3">
    {TRACKS.map((track) => {
      const plans = data.plans.filter((plan) => plan.track === track);
      return <section key={track} className={card}>
        <h3 className="font-bold text-slate-900">{TRACK_INFO[track].label}</h3>
        <p className="text-[12px] text-slate-500">প্রথম {banglaNumber(TRIAL_DAYS)} দিন ফ্রি (সব ফিচার), তারপর এই plan-গুলো — প্রতিটায় সব কিছু।</p>
        {plans.length ? <ul className="mt-1 divide-y divide-slate-100">{plans.map((plan) => <PlanRow key={plan.id} plan={plan} plans={plans} />)}</ul> : <p className="mt-2 text-sm text-slate-500">কোনো plan নেই — migration <code>20261216010000_track_plans</code> চালানো হয়েছে কি না দেখুন।</p>}
      </section>;
    })}
    <section className={card}>
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" checked={data.gatewayEnabled} disabled={pending} onChange={(event) => run(() => saveGateway({ gatewayEnabled: event.target.checked }), event.target.checked ? "Online payment চালু" : "Online payment বন্ধ")} className="size-4 accent-blue-600" />
        Online payment (SSLCommerz) customer-দের দেখাও
      </label>
      {!gatewayConfigured ? <p className="mt-1 text-[12px] text-amber-700">SSLCommerz-এর env vars নেই — চালু করলেও দেখাবে না।</p> : null}
    </section>
  </div>;
}
