import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ConfusionBoard } from "@/components/confusions/confusion-board";
import { requireUser } from "@/lib/auth";
import { pickTrack, trackFromParam, trackParam } from "@/lib/tracks";
import { listConfusions } from "@/server/actions/confusions";
import { getSubjects, getTopicNodes } from "@/server/queries";
import { tracksOf } from "@/server/tracks";

export const metadata = { title: "Confusion — Medhabi BD" };

/** One page for both study tracks; ?track= says whose confusions it lists. */
export default async function ConfusionsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireUser();
  const [params, tracks] = await Promise.all([searchParams, tracksOf(user)]);
  // No track picked yet: AppLayout sends them to /welcome too.
  if (!tracks.length) redirect("/welcome");
  const track = pickTrack(tracks, trackFromParam(params.track));
  // Opened without a track (the assistant, an old link) or with one they don't have: settle the URL,
  // since the menu highlights by it. Other filters are kept.
  if (params.track !== trackParam(track)) {
    const next = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) if (typeof value === "string") next.set(key, value);
    next.set("track", trackParam(track));
    redirect(`/confusions?${next}`);
  }
  const [items, subjects, topics] = await Promise.all([listConfusions(track), getSubjects(user.id), getTopicNodes(user.id)]);
  return <Suspense><ConfusionBoard track={track} tracks={tracks} items={items} subjects={subjects.map((subject) => ({ id: subject.id, name: subject.name }))} topics={topics} /></Suspense>;
}
