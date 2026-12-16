"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { PlanShop } from "@/components/billing/plan-shop";
import { getBillingOverview } from "@/server/actions/billing";
import { TRACK_INFO, TRACKS, type Track } from "@/lib/tracks";
import { cn } from "@/lib/utils";

/** The plan purchase inside the chat: the same plan cards, server prices and payment methods as the Plans page. */
export function ChatPurchase() {
  const overview = useQuery({ queryKey: ["billing-overview"], queryFn: () => getBillingOverview(), staleTime: 30_000 });
  const [picked, setPicked] = useState<Track | null>(null);
  if (overview.isPending) return <p className="flex items-center gap-2 py-2 text-sm text-zinc-500"><Loader2 className="size-4 animate-spin" /> Plans আনছি…</p>;
  if (overview.isError || !overview.data) return <p className="py-2 text-sm text-red-600">Plans আনা গেল না। Plans পাতা থেকে চেষ্টা করো।</p>;
  const track = picked ?? overview.data.tracks.find((item) => item.chosen)?.track ?? "JOB";
  return <div className="space-y-2">
    <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
      {TRACKS.map((item) => <button key={item} type="button" onClick={() => setPicked(item)} className={cn("h-9 rounded-lg text-[13px] font-semibold", track === item ? "bg-white text-blue-700 shadow-sm" : "text-slate-600")}>{TRACK_INFO[item].short}</button>)}
    </div>
    <PlanShop key={track} overview={overview.data} track={track} source="chat" onSubmitted={() => void overview.refetch()} />
  </div>;
}
