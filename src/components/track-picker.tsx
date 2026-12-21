"use client";

import { TRACK_INFO, type Track } from "@/lib/tracks";
import { cn } from "@/lib/utils";

/** Job before admission, as in the menus. */
const ORDER: Track[] = ["JOB", "ADMISSION"];

/** চাকরি | অ্যাডমিশন: which study track something belongs to. Show it only to users with both. */
export function TrackPicker({ value, onChange }: { value: Track; onChange: (track: Track) => void }) {
  return <div role="group" aria-label="কোন পড়াশোনার" className="grid grid-cols-2 gap-1 rounded-2xl bg-zinc-100 p-1">
    {ORDER.map((track) => <button
      key={track}
      type="button"
      aria-pressed={value === track}
      onClick={() => { if (value !== track) onChange(track); }}
      className={cn("h-10 rounded-xl text-sm font-medium transition", value === track ? "bg-blue-600 text-white shadow-sm" : "text-zinc-500 hover:text-zinc-800")}
    >{TRACK_INFO[track].short}</button>)}
  </div>;
}
