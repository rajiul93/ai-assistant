"use client";

import type { ReactNode } from "react";
import { openTool, type ToolId } from "@/components/nav-links";

/** A Home tile that opens a quick tool's dialog instead of a page (the tile grid is server-rendered). */
export function ToolTileButton({ tool, className, children }: { tool: ToolId; className: string; children: ReactNode }) {
  return <button type="button" onClick={() => openTool(tool)} className={className}>{children}</button>;
}
