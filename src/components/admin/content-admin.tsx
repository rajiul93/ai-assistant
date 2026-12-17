"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { formatDateTime } from "@/lib/dayjs";
import { errorMessage } from "@/lib/user-error";
import { saveSiteContent, type getSiteContent } from "@/server/actions/site-content";

type Spot = Awaited<ReturnType<typeof getSiteContent>>[number];

const field = "h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm outline-none focus:border-zinc-400";

/** Admin → Content management: one card per spot (link, button text, on/off). */
export function ContentAdmin({ spots }: { spots: Spot[] }) {
  return <div className="space-y-4">
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Content management</h1>
      <p className="mt-1 text-sm text-zinc-500">এখানে দেওয়া লিংক আর লেখা সবাই দেখে।</p>
    </div>
    {spots.map((spot) => <SpotCard key={spot.key} spot={spot} />)}
  </div>;
}

function SpotCard({ spot }: { spot: Spot }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [label, setLabel] = useState(spot.label);
  const [url, setUrl] = useState(spot.url);
  const [enabled, setEnabled] = useState(spot.enabled);
  const changed = label !== spot.label || url !== spot.url || enabled !== spot.enabled;

  const save = () => start(async () => {
    try {
      await saveSiteContent({ key: spot.key, label, url, enabled });
      toast.success("সেভ হলো");
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error, "সেভ করা গেল না।"));
    }
  });

  return <form onSubmit={(event) => { event.preventDefault(); save(); }} className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-4">
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 className="font-semibold">{spot.title}</h2>
        <p className="mt-0.5 text-xs leading-relaxed text-zinc-500">{spot.hint}</p>
      </div>
      <label className="flex shrink-0 cursor-pointer items-center gap-2 text-sm">
        <input type="checkbox" checked={enabled} onChange={(event) => setEnabled(event.target.checked)} className="size-4 accent-emerald-600" />
        দেখাও
      </label>
    </div>
    <label className="block space-y-1">
      <span className="text-xs font-medium text-zinc-600">লিংক</span>
      <input type="url" inputMode="url" value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://…" className={field} />
    </label>
    <label className="block space-y-1">
      <span className="text-xs font-medium text-zinc-600">বাটনের লেখা</span>
      <input value={label} onChange={(event) => setLabel(event.target.value)} maxLength={40} placeholder={spot.defaultLabel} className={field} />
    </label>
    <div className="flex flex-wrap items-center gap-2">
      <button type="submit" disabled={busy || !changed} className="flex h-10 items-center gap-2 rounded-xl bg-slate-950 px-4 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50">
        {busy ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} সেভ করো
      </button>
      {spot.url ? <a href={spot.url} target="_blank" rel="noopener noreferrer" className="flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm text-zinc-600 ring-1 ring-zinc-200 hover:bg-zinc-50"><ExternalLink className="size-4" /> খুলে দেখো</a> : null}
      {spot.updatedAt ? <span className="ml-auto text-xs text-zinc-400">শেষ বদল {formatDateTime(new Date(spot.updatedAt))}</span> : null}
    </div>
  </form>;
}
