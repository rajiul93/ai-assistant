"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { PaymentMethod } from "@prisma/client";
import { ArrowLeft, Check, CheckCircle2, ChevronDown, Copy, Info, CreditCard, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { methodNames, taka } from "@/lib/billing-display";
import { formatBdPhone } from "@/lib/phone";
import { APP_TIMEZONE, dayjs } from "@/lib/dayjs";
import { banglaNumber } from "@/lib/bangla-numbers";
import { perMonth, savingPct, type PlanOffer } from "@/lib/pricing";
import { TRACK_INFO, TRIAL_DAYS, type Track } from "@/lib/tracks";
import { planFeatures, readyFeatureCount } from "@/lib/plan-features";
import { cn } from "@/lib/utils";
import { payWithCredit, startOnlinePayment, submitPayment, type getBillingOverview } from "@/server/actions/billing";
import { errorMessage } from "@/lib/user-error";

export type BillingOverview = Awaited<ReturnType<typeof getBillingOverview>>;
export type PurchaseSource = "page" | "chat" | "welcome";

const card = "rounded-3xl bg-white shadow-[0_6px_24px_-12px_rgba(15,23,42,0.15)]";
const methodStyle: Record<PaymentMethod, string> = {
  BKASH: "bg-pink-50 text-pink-700 ring-pink-200 data-[on=true]:bg-pink-600 data-[on=true]:text-white data-[on=true]:ring-pink-600",
  NAGAD: "bg-orange-50 text-orange-700 ring-orange-200 data-[on=true]:bg-orange-500 data-[on=true]:text-white data-[on=true]:ring-orange-500",
  SSLCOMMERZ: "bg-blue-50 text-blue-700 ring-blue-200 data-[on=true]:bg-blue-600 data-[on=true]:text-white data-[on=true]:ring-blue-600",
};
export const shortDate = (date: Date) => dayjs(date).tz(APP_TIMEZONE).format("D MMM YYYY");

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return <button type="button" aria-label={`${label} কপি`} onClick={() => void navigator.clipboard.writeText(value).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 1500); }).catch(() => toast.error("কপি করা গেল না।"))} className="flex size-8 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100">
    {copied ? <Check className="size-4 text-emerald-600" /> : <Copy className="size-4" />}
  </button>;
}

const field = "h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-[15px] outline-none focus:border-blue-300 focus:bg-white";
const payButton = "flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 text-[15px] font-semibold text-white shadow-[0_10px_24px_-12px_rgba(37,99,235,0.9)] transition hover:bg-blue-700 disabled:opacity-50";

/**
 * Pay for one plan: bKash/Nagad Send Money (checked by an admin) or online through SSLCommerz.
 * `beforePay` runs first (on /welcome it adds the track, so the user can come back into the app
 * from the payment gateway).
 */
function Checkout({ plan, overview, source, onBack, onSubmitted, beforePay }: { plan: PlanOffer; overview: BillingOverview; source: PurchaseSource; onBack: () => void; onSubmitted?: () => void; beforePay?: () => Promise<void> }) {
  const router = useRouter();
  const methods: PaymentMethod[] = [...overview.accounts.map((account) => account.method), ...(overview.gateway ? ["SSLCOMMERZ" as const] : [])];
  const [method, setMethod] = useState<PaymentMethod | null>(methods.length === 1 ? methods[0] : null);
  const [sender, setSender] = useState("");
  const [trxId, setTrxId] = useState("");
  const [phone, setPhone] = useState(overview.phone ? formatBdPhone(overview.phone).replace("-", "") : "");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState<{ amount: number; label: string } | null>(null);
  const account = overview.accounts.find((item) => item.method === method) ?? null;
  const choice = { planId: plan.id, source };
  // Affiliate credit comes off the price on the server too; this is only what the page shows.
  const credit = Math.min(overview.credit, plan.priceBdt);
  const toPay = plan.priceBdt - credit;

  async function payByCredit() {
    setSaving(true);
    try {
      await beforePay?.();
      const result = await payWithCredit(choice);
      toast.success(`${result.label} চালু হলো — রেফারের আয় দিয়ে`);
      onSubmitted?.();
      router.refresh();
      onBack();
    } catch (error) {
      toast.error(errorMessage(error, "রেফারের আয় দিয়ে নেওয়া গেল না।"));
    } finally {
      setSaving(false);
    }
  }

  async function payManually() {
    if (!account) return;
    setSaving(true);
    try {
      await beforePay?.();
      const result = await submitPayment({ ...choice, method: account.method, senderNumber: sender, transactionId: trxId });
      setDone({ amount: result.amountBdt, label: result.label });
      onSubmitted?.();
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error, "Payment জমা দেওয়া গেল না।"));
    } finally {
      setSaving(false);
    }
  }

  async function payOnline() {
    setSaving(true);
    try {
      await beforePay?.();
      const { url } = await startOnlinePayment({ ...choice, phone });
      window.location.assign(url);
    } catch (error) {
      toast.error(errorMessage(error, "Online payment খোলা গেল না।"));
      setSaving(false);
    }
  }

  if (done) return <div className="rounded-3xl bg-emerald-50 p-4 text-sm text-emerald-900 ring-1 ring-emerald-200">
    <p className="flex items-center gap-2 text-base font-bold"><CheckCircle2 className="size-5" /> Payment জমা হয়েছে</p>
    <p className="mt-1 leading-relaxed">{done.label} — {taka(done.amount)}। Admin Transaction ID মিলিয়ে approve করলেই plan চালু হবে{source === "welcome" ? " — ততক্ষণ ফ্রি ট্রায়াল চলবে" : ""}।</p>
  </div>;

  return <section className={cn(card, "space-y-3 p-3.5 sm:p-5")}>
    {/* What is being bought, and its price. */}
    <div className="flex items-start gap-2">
      <button type="button" onClick={onBack} aria-label="অন্য plan বাছুন" className="-ml-1 flex size-9 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"><ArrowLeft className="size-5" /></button>
      <div className="min-w-0 flex-1">
        <p className="truncate font-bold leading-tight">{TRACK_INFO[plan.track].label} · {plan.label}</p>
        <p className="text-xs text-slate-500">সব ফিচার, AI সহ · মাসে {taka(perMonth(plan))}</p>
      </div>
      <p className="shrink-0 text-xl font-extrabold tabular-nums">{taka(plan.priceBdt)}</p>
    </div>
    {credit > 0 ? <div className="flex items-center justify-between gap-2 rounded-2xl bg-teal-50 px-3 py-2 text-sm text-teal-900 ring-1 ring-teal-200">
      <span>রেফারের আয় <b className="tabular-nums">−{taka(credit)}</b></span>
      <span>দিতে হবে <b className="tabular-nums">{taka(toPay)}</b></span>
    </div> : null}
    {credit > 0 && toPay === 0 ? <button type="button" disabled={saving} onClick={() => void payByCredit()} className={payButton}>{saving ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} রেফারের আয় দিয়ে নাও</button> : null}

    {toPay === 0 ? null : methods.length ? <div className={cn("grid gap-2", methods.length === 3 ? "grid-cols-3" : methods.length === 2 ? "grid-cols-2" : "grid-cols-1")}>
      {methods.map((item) => <button key={item} type="button" data-on={method === item} onClick={() => setMethod(item)} className={cn("flex h-11 items-center justify-center gap-1.5 rounded-2xl px-2 text-sm font-semibold ring-1 transition", methodStyle[item])}>
        {item === "SSLCOMMERZ" ? <><CreditCard className="size-4" /> Card/অন্য</> : methodNames[item]}
      </button>)}
    </div> : <p className="rounded-2xl bg-amber-50 p-3 text-sm text-amber-800">এখন কোনো payment পদ্ধতি চালু নেই। একটু পরে আবার চেষ্টা করুন।</p>}
    {!method && methods.length > 1 ? <p className="text-center text-xs text-slate-500">কীভাবে দেবেন, বেছে নিন</p> : null}

    {account && toPay > 0 ? <form className="space-y-2.5" onSubmit={(event) => { event.preventDefault(); void payManually(); }}>
      <p className="text-[13px] text-slate-600">{methodNames[account.method]} app থেকে এই নম্বরে <b>Send Money</b> করুন:</p>
      <div className="grid grid-cols-[1fr_auto] divide-y divide-slate-100 rounded-2xl bg-slate-50 ring-1 ring-slate-200">
        <div className="col-span-2 flex items-center gap-2 px-3 py-1.5"><span className="w-10 shrink-0 text-[11px] text-slate-500">নম্বর</span><span className="min-w-0 flex-1 truncate font-mono text-base font-semibold">{account.number}</span><span className="text-[10.5px] text-slate-400">{account.accountType}</span><CopyButton value={account.number} label="নম্বর" /></div>
        <div className="col-span-2 flex items-center gap-2 px-3 py-1.5"><span className="w-10 shrink-0 text-[11px] text-slate-500">টাকা</span><span className="min-w-0 flex-1 text-base font-semibold tabular-nums">{taka(toPay)}</span><CopyButton value={String(toPay)} label="টাকা" /></div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <label className="min-w-0 space-y-1"><span className="block text-[11px] font-medium text-slate-600">যে নম্বর থেকে</span><input value={sender} onChange={(event) => setSender(event.target.value)} inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" required className={field} /></label>
        <label className="min-w-0 space-y-1"><span className="block text-[11px] font-medium text-slate-600">TrxID (SMS-এ)</span><input value={trxId} onChange={(event) => setTrxId(event.target.value.toUpperCase())} autoCapitalize="characters" autoComplete="off" placeholder="9GH4K2L8QX" required className={cn(field, "uppercase")} /></label>
      </div>
      <button type="submit" disabled={saving || !sender.trim() || !trxId.trim()} className={payButton}>{saving ? <Loader2 className="size-4 animate-spin" /> : null} জমা দিন · {taka(toPay)}</button>
    </form> : null}

    {method === "SSLCOMMERZ" && toPay > 0 ? <form className="space-y-2.5" onSubmit={(event) => { event.preventDefault(); void payOnline(); }}>
      <p className="text-[13px] text-slate-600">Card, bKash, Nagad, Rocket বা internet banking — SSLCommerz-এর নিরাপদ পাতায়। টাকা কাটা হলেই plan চালু।</p>
      <label className="block space-y-1"><span className="block text-[11px] font-medium text-slate-600">আপনার মোবাইল নম্বর</span><input value={phone} onChange={(event) => setPhone(event.target.value)} inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" required className={field} /></label>
      <button type="submit" disabled={saving || !phone.trim()} className={payButton}>{saving ? <Loader2 className="size-4 animate-spin" /> : <CreditCard className="size-4" />} {taka(toPay)} দিন</button>
    </form> : null}
  </section>;
}

const AiBadge = () => <span className="inline-flex items-center gap-0.5 rounded-full bg-violet-50 px-1 py-px align-middle text-[9.5px] font-bold leading-none text-violet-700 ring-1 ring-violet-200"><Sparkles className="size-2.5" />AI</span>;
const SoonBadge = () => <span className="inline-flex rounded-full bg-amber-50 px-1 py-px align-middle text-[9.5px] font-bold leading-none text-amber-800 ring-1 ring-amber-200">শীঘ্রই</span>;

/**
 * Every feature a plan opens, inside the price card (owner, 2026-12-16: a long list under the
 * cards was too much on a phone). Step headings and feature names only; the ⓘ next to a feature
 * opens its one-line description right there. The list is src/lib/plan-features.ts.
 */
function CardFeatures({ track }: { track: Track }) {
  const [info, setInfo] = useState<string | null>(null);
  return <ol className="mt-2.5 space-y-2.5 border-t border-slate-100 pt-2.5">
    {planFeatures(track).map((group, index) => <li key={group.title}>
      <p className="text-[11px] font-bold uppercase tracking-wide text-blue-700">{banglaNumber(index + 1)} · {group.title}</p>
      <ul className="mt-1 space-y-1">
        {group.items.map((item) => {
          const id = `${group.title}/${item.title}`;
          const open = info === id;
          return <li key={item.title}>
            <div className="flex items-start gap-1">
              <Check className={cn("mt-0.5 size-3.5 shrink-0", item.soon ? "text-slate-300" : "text-emerald-600")} />
              <span className={cn("min-w-0 flex-1 text-[12px] leading-snug", item.soon ? "text-slate-400" : "text-slate-700")}>
                {item.title}{item.ai ? <> <AiBadge /></> : null}{item.soon ? <> <SoonBadge /></> : null}
              </span>
              <button type="button" onClick={() => setInfo(open ? null : id)} aria-expanded={open} aria-label={`${item.title} — কী করে`} className={cn("-my-1 -mr-1 flex size-6 shrink-0 items-center justify-center rounded-full transition", open ? "bg-blue-50 text-blue-600" : "text-slate-400 hover:bg-slate-100")}>
                <Info className="size-3.5" />
              </button>
            </div>
            {open ? <p className="ml-[18px] mt-1 rounded-lg bg-slate-50 px-2 py-1.5 text-[11.5px] leading-relaxed text-slate-600 ring-1 ring-slate-200/80">{item.detail}</p> : null}
          </li>;
        })}
      </ul>
    </li>)}
  </ol>;
}

/**
 * One card in the row of four: its name, price, button, a few headline lines, and — behind "সব
 * ফিচার" (opened for all four cards at once, so the row stays even) — every feature.
 */
function PlanCard({ title, price, sub, badge, highlight, features, action, track, showAll, onShowAll }: { title: string; price: string; sub?: string; badge?: string; highlight?: boolean; features: string[]; action: React.ReactNode; track: Track; showAll: boolean; onShowAll: () => void }) {
  return <div className={cn("relative flex min-w-0 flex-col rounded-3xl bg-white p-3.5 ring-1 sm:p-4", highlight ? "ring-2 ring-blue-500 shadow-[0_14px_30px_-18px_rgba(37,99,235,0.7)]" : "ring-slate-200/80 shadow-[0_6px_24px_-14px_rgba(15,23,42,0.25)]")}>
    {badge ? <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-amber-400 px-2.5 py-0.5 text-[10.5px] font-bold text-amber-950">{badge}</span> : null}
    <p className="text-[13.5px] font-bold text-slate-700">{title}</p>
    <p className="mt-1 text-[22px] font-extrabold leading-tight tabular-nums text-slate-950">{price}</p>
    <p className="min-h-4 text-[11.5px] text-slate-500">{sub}</p>
    <ul className="mt-2.5 space-y-1">
      {features.map((line) => <li key={line} className="flex items-start gap-1.5 text-[12px] leading-snug text-slate-600"><Check className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />{line}</li>)}
    </ul>
    <div className="mt-3">{action}</div>
    <button type="button" onClick={onShowAll} aria-expanded={showAll} className="mt-2 flex h-8 w-full items-center justify-center gap-1 rounded-lg text-[12px] font-semibold text-blue-700 hover:bg-blue-50">
      {showAll ? "ফিচার লুকাও" : `সব ${banglaNumber(readyFeatureCount(track))}টা ফিচার দেখো`}<ChevronDown className={cn("size-3.5 transition-transform", showAll && "rotate-180")} />
    </button>
    {showAll ? <CardFeatures track={track} /> : null}
  </div>;
}

const PAID_LINES = ["সব ফিচার খোলা", "পেইড AI — দরকারি কাজে সাহায্য", "সমাধান ও ব্যাখ্যা"];

const cardButton = "flex h-10 w-full items-center justify-center gap-1.5 rounded-xl text-[13.5px] font-semibold transition active:scale-[0.99] disabled:opacity-60";

/**
 * A track's four plans side by side (owner, 2026-12-16): the free week, then 1 / 3 / 6 months, each
 * with everything included — and paying for the one picked. Prices come from the server; the
 * client sends only the plan's id. Two to a row on phones, four on wide screens.
 */
export function PlanShop({ overview, track, source, onTrial, trialBusy, beforePay, onSubmitted }: {
  overview: BillingOverview;
  track: Track;
  source: PurchaseSource;
  /** Starts this track's free week; without it the trial card only shows its state. */
  onTrial?: () => void;
  trialBusy?: boolean;
  beforePay?: () => Promise<void>;
  onSubmitted?: () => void;
}) {
  const [picked, setPicked] = useState<PlanOffer | null>(null);
  const [showAll, setShowAll] = useState(false);
  const plans = overview.plans.filter((plan) => plan.track === track);
  const state = overview.tracks.find((item) => item.track === track);
  if (picked) return <Checkout plan={picked} overview={overview} source={source} onBack={() => setPicked(null)} onSubmitted={onSubmitted} beforePay={beforePay} />;

  const best = plans.reduce<{ id: string; pct: number } | null>((top, plan) => { const pct = savingPct(plan, plans); return pct && (!top || pct > top.pct) ? { id: plan.id, pct } : top; }, null);
  const trialEnds = state?.trialEndsAt ? new Date(state.trialEndsAt) : null;
  const trialAction = state?.trialRunning && trialEnds
    ? <p className={cn(cardButton, "bg-emerald-50 text-emerald-700")}><Sparkles className="size-4" />চলছে · {shortDate(trialEnds)}</p>
    : trialEnds
      ? <p className={cn(cardButton, "bg-slate-100 text-slate-500")}>নেওয়া হয়ে গেছে</p>
      : state?.chosen
        ? <p className={cn(cardButton, "bg-slate-100 text-slate-500")}>প্রযোজ্য নয়</p>
        : onTrial
          ? <button type="button" disabled={trialBusy} onClick={onTrial} className={cn(cardButton, "bg-blue-600 text-white shadow-[0_10px_20px_-12px_rgba(37,99,235,0.9)] hover:bg-blue-700")}>{trialBusy ? <Loader2 className="size-4 animate-spin" /> : null}ফ্রি শুরু করো</button>
          : <p className={cn(cardButton, "bg-slate-100 text-slate-500")}>প্রথমবার পাবে</p>;

  return <div className="grid grid-cols-2 gap-x-2.5 gap-y-4 pt-2.5 lg:grid-cols-4">
    <PlanCard title={`${banglaNumber(TRIAL_DAYS)} দিন`} price="ফ্রি" sub="টাকা বা কার্ড লাগবে না" features={["সব ফিচার খোলা", "পেইড AI সহ", "একবারই পাবে"]} track={track} showAll={showAll} onShowAll={() => setShowAll(!showAll)} highlight={Boolean(onTrial) && !state?.chosen} action={trialAction} />
    {plans.map((plan) => {
      const pct = savingPct(plan, plans);
      return <PlanCard
        key={plan.id}
        title={plan.label}
        price={taka(plan.priceBdt)}
        sub={plan.days > 30 ? `মাসে ${taka(perMonth(plan))}${pct ? ` · ${banglaNumber(pct)}% কম` : ""}` : "প্রতি মাসে"}
        badge={best?.id === plan.id ? "সেরা দাম" : undefined}
        highlight={best?.id === plan.id}
        features={PAID_LINES} track={track} showAll={showAll} onShowAll={() => setShowAll(!showAll)}
        action={<button type="button" onClick={() => setPicked(plan)} className={cn(cardButton, best?.id === plan.id ? "bg-blue-600 text-white hover:bg-blue-700" : "bg-slate-900 text-white hover:bg-slate-800")}>এটা নাও</button>}
      />;
    })}
    {!plans.length ? <p className="col-span-full rounded-3xl border border-dashed border-slate-300 p-5 text-center text-sm text-slate-500">এখন কোনো plan বিক্রি হচ্ছে না।</p> : null}
  </div>;
}
