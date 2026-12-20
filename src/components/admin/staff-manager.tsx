"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Crown, Loader2, ShieldCheck, UserMinus, UserPlus, UserRound } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { addStaff, removeStaff, setStaffRole, type StaffRole } from "@/server/actions/staff";
import { errorMessage } from "@/lib/user-error";

type Row = { id: string; name: string | null; email: string; image: string | null; superAdmin: boolean; me: boolean; role: StaffRole };

const ROLES: Array<{ id: StaffRole; label: string; hint: string }> = [
  { id: "ADMIN", label: "Admin", hint: "অ্যাপের সব কিছু খোলা (দুই track, AI, সব exam) — admin পেজ নয়" },
  { id: "SUB_SUPER_ADMIN", label: "Sub super admin", hint: "এর সাথে admin পেজ: Billing, Affiliates, Customers, Bank upload, শব্দভান্ডার" },
  { id: "DATA_ENTRY", label: "ডাটা এন্ট্রি", hint: "শুধু বিষয়ভিত্তিক পড়াশোনার ডাটা (বিষয়, অধ্যায়, লেখা, MCQ, সংক্ষিপ্ত প্রশ্ন); অন্য admin পেজ নয়" },
];

function useRun() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = (action: () => Promise<unknown>, done: string, after?: () => void) => start(async () => {
    try { await action(); toast.success(done); after?.(); router.refresh(); } catch (error) { toast.error(errorMessage(error, "করা গেল না।")); }
  });
  return { pending, run };
}

/** Admin or sub super admin, as two buttons; what each means is written under them. */
function RolePicker({ value, disabled, onChange }: { value: StaffRole; disabled?: boolean; onChange: (next: StaffRole) => void }) {
  return <div className="space-y-1.5">
    <div role="radiogroup" aria-label="Role" className="grid grid-cols-3 gap-1.5">
      {ROLES.map((item) => {
        const on = value === item.id;
        return <button key={item.id} type="button" role="radio" aria-checked={on} disabled={disabled} onClick={() => !on && onChange(item.id)} className={cn("inline-flex h-9 items-center justify-center gap-1 rounded-xl px-2 text-xs font-semibold ring-1 transition disabled:opacity-60", on ? "bg-blue-600 text-white ring-blue-600" : "bg-white text-zinc-600 ring-zinc-200 active:scale-95")}>
          {on ? <Check className="size-3.5" strokeWidth={3} /> : null}{item.label}
        </button>;
      })}
    </div>
    <p className="text-[11px] leading-snug text-zinc-500">{ROLES.find((item) => item.id === value)?.hint}</p>
  </div>;
}

function Avatar({ row }: { row: Row }) {
  return row.image
    // eslint-disable-next-line @next/next/no-img-element -- Google profile photos; next/image would need their host configured.
    ? <img src={row.image} alt="" referrerPolicy="no-referrer" className="size-10 shrink-0 rounded-full object-cover" />
    : <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-zinc-500"><UserRound className="size-5" /></span>;
}

/**
 * Staff and their permissions. Customers (block, AI pause, cancel) moved to the Customers page;
 * here only who is staff and what each may do.
 */
export function StaffManager({ rows }: { rows: Row[] }) {
  const { pending, run } = useRun();
  const [email, setEmail] = useState("");
  const [picked, setPicked] = useState<StaffRole>("ADMIN");
  const [removing, setRemoving] = useState<Row | null>(null);

  function add() {
    if (!email.trim()) { toast.error("Email দিন"); return; }
    run(() => addStaff({ email, role: picked }), `${email.trim()} এখন ${picked === "ADMIN" ? "admin" : "sub super admin"}`, () => { setEmail(""); setPicked("ADMIN"); });
  }

  return <div className="space-y-3">
    <div>
      <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Staff</h1>
      <p className="text-xs text-zinc-500 sm:text-sm">আমাদের staff আর কার কোন role। Admin পেজগুলো শুধু আপনি আর sub super admin-রা দেখেন।</p>
    </div>

    <section className="space-y-2.5 rounded-2xl border border-zinc-200 bg-white p-3.5">
      <h2 className="flex items-center gap-1.5 text-sm font-semibold"><UserPlus className="size-4 text-blue-600" /> নতুন staff যোগ করুন</h2>
      <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" inputMode="email" autoComplete="off" placeholder="তার Prep account-এর email" aria-label="Staff email" className="h-11 w-full rounded-xl border border-zinc-200 px-3 text-sm outline-none focus:border-zinc-400" />
      <RolePicker value={picked} onChange={setPicked} />
      <button type="button" onClick={add} disabled={pending} className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-zinc-950 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-50">{pending ? <Loader2 className="size-4 animate-spin" /> : <UserPlus className="size-4" />} Staff বানাও</button>
      <p className="text-[11px] text-zinc-500">তাকে আগে একবার Prep-এ sign in করতে হবে।</p>
    </section>

    <ul className="space-y-2">
      {rows.map((row) => {
        const editable = !row.superAdmin && !row.me;
        return <li key={row.id} className={cn("rounded-2xl border bg-white p-3.5", row.superAdmin ? "border-violet-200" : "border-zinc-200")}>
          <div className="flex items-center gap-3">
            <Avatar row={row} />
            <div className="min-w-0 flex-1">
              <p className="flex min-w-0 items-center gap-1.5 font-semibold"><span className="truncate">{row.name || row.email}</span>{row.me ? <span className="shrink-0 rounded-full bg-zinc-100 px-1.5 text-[10px] font-semibold text-zinc-600">আপনি</span> : null}</p>
              <p className="truncate text-xs text-zinc-500">{row.email}</p>
            </div>
            {row.superAdmin
              ? <span className="flex shrink-0 items-center gap-1 rounded-full bg-violet-100 px-2.5 py-1 text-xs font-semibold text-violet-800"><Crown className="size-3.5" /> Super admin</span>
              : editable ? <button type="button" disabled={pending} onClick={() => setRemoving(row)} aria-label={`${row.email} কে staff থেকে বাদ দাও`} className="flex h-9 shrink-0 items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-red-600 ring-1 ring-red-200 hover:bg-red-50 disabled:opacity-50"><UserMinus className="size-3.5" /> বাদ দাও</button> : null}
          </div>
          <div className="mt-3">
            {row.superAdmin
              ? <p className="flex items-center gap-1.5 text-xs text-violet-800"><ShieldCheck className="size-4" /> সব কিছু — বদলানো যায় না</p>
              : <RolePicker value={row.role} disabled={pending || !editable} onChange={(next) => run(() => setStaffRole({ userId: row.id, role: next }), next === "ADMIN" ? "এখন admin" : "এখন sub super admin")} />}
          </div>
        </li>;
      })}
    </ul>

    <AlertDialog open={Boolean(removing)} onOpenChange={(value) => !value && setRemoving(null)}>
      <AlertDialogContent>
        <AlertDialogTitle>{removing?.name || removing?.email} কে staff থেকে বাদ দেবেন?</AlertDialogTitle>
        <AlertDialogDescription>সে সাধারণ user হয়ে যাবে: কোনো admin পেজ খুলবে না, আর অ্যাপ ব্যবহারে plan লাগবে। তার নিজের ডেটা থাকবে। পরে আবার staff করা যায়।</AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogCancel>রাখো</AlertDialogCancel>
          <AlertDialogAction disabled={pending} onClick={() => { const row = removing; setRemoving(null); if (row) run(() => removeStaff({ userId: row.id }), `${row.name || row.email} এখন আর staff নন`); }} className="bg-red-600 hover:bg-red-700">বাদ দাও</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>;
}
