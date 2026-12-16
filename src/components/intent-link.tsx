"use client";

import { useState, type ComponentProps } from "react";
import Link from "next/link";

/**
 * A Link that prefetches only when the user shows intent — pointer over it, a touch, or keyboard
 * focus — instead of as soon as it scrolls into view (owner asked to cut server traffic,
 * 2026-12-16). Every signed-in page is dynamic with a loading boundary, so each viewport prefetch
 * is a server request; the sidebar and Home's tiles alone held ~25 such links on every page view.
 * `prefetch={null}` (Next's default) takes over once intent is seen. See
 * node_modules/next/dist/docs/01-app/02-guides/prefetching.md ("Hover-triggered prefetch").
 */
export function IntentLink({ onPointerEnter, onTouchStart, onFocus, ...props }: ComponentProps<typeof Link>) {
  const [active, setActive] = useState(false);
  return <Link
    {...props}
    prefetch={active ? null : false}
    onPointerEnter={(event) => { setActive(true); onPointerEnter?.(event); }}
    onTouchStart={(event) => { setActive(true); onTouchStart?.(event); }}
    onFocus={(event) => { setActive(true); onFocus?.(event); }}
  />;
}
