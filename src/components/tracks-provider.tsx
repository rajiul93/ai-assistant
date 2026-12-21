"use client";

import { createContext, useContext } from "react";
import type { Track } from "@/lib/tracks";

const TracksContext = createContext<readonly Track[]>([]);

/** Gives any signed-in component the tracks whose menus this user sees (staff: both). */
export function TracksProvider({ tracks, children }: { tracks: readonly Track[]; children: React.ReactNode }) {
  return <TracksContext.Provider value={tracks}>{children}</TracksContext.Provider>;
}

export const useTracks = () => useContext(TracksContext);
