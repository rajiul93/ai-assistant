import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight, type LucideIcon } from "lucide-react";

/**
 * The Question Bank is nested pages of card grids (docs/question-bank-v2-plan.md):
 * General → subjects → chapters → one chapter, and বিগত বছরের প্রশ্ন → categories → years/sets → one set.
 */

export const BANK_HOME = { label: "প্রশ্ন ব্যাংক", href: "/question-bank" };
export const GENERAL = { label: "বিষয়ভিত্তিক পড়া", href: "/question-bank/general" };
export const PREVIOUS = { label: "বিগত বছরের প্রশ্ন", href: "/question-bank/previous" };
/** The admission track's view of the same General half (shared subjects and chapters). */
export const ADMISSION_SUBJECTS = { label: "বিষয়ভিত্তিক পড়া", href: "/admission/subjects" };

/** "প্রশ্ন ব্যাংক › ১১–২০ গ্রেড › বিগত সালের প্রশ্ন": every level but the last is a link back. */
export function BankBreadcrumb({ trail }: { trail: Array<{ label: string; href?: string }> }) {
  return <nav aria-label="প্রশ্ন ব্যাংকে কোথায় আছেন" className="flex flex-wrap items-center gap-1 text-sm text-zinc-500">
    {trail.map((item, index) => <span key={index} className="flex min-w-0 items-center gap-1">
      {index ? <ChevronRight className="size-3.5 shrink-0 text-zinc-300" /> : null}
      {item.href ? <Link href={item.href} className="truncate hover:text-zinc-900">{item.label}</Link> : <span className="truncate font-medium text-zinc-800">{item.label}</span>}
    </span>)}
  </nav>;
}

/**
 * One card of a grid level: the icon and the short name, an optional description under them (two
 * lines at most), then what's inside. Staff controls sit top-right. A narrow card (two per row on
 * phones) puts the name under the icon: beside it, the staff controls left the name no width at all.
 */
export function BankTile({ href, icon: Icon, title, description, detail, tone = "bg-indigo-50 text-indigo-700", surface = "border-zinc-200 bg-white hover:border-zinc-300", actions, row = false }: { href: string; icon: LucideIcon; title: string; description?: string | null; detail: string; tone?: string; /** The card's own background and border. */ surface?: string; actions?: ReactNode; /** A short full-width row (icon, name, what's inside), one per line on phones. */ row?: boolean }) {
  if (row) return <div className="relative">
    <Link href={href} className={`group flex items-center gap-3 rounded-2xl border px-3 py-3 transition hover:shadow-sm ${surface} ${actions ? "pr-20" : "pr-9"}`}>
      <span className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${tone}`}><Icon className="size-5" /></span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-base font-semibold leading-snug group-hover:underline group-hover:underline-offset-2">{title}</span>
        <span className="mt-0.5 block text-xs text-zinc-500">{detail}</span>
      </span>
      {actions ? null : <ChevronRight className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400" />}
    </Link>
    {actions ? <div className="absolute right-2 top-1/2 flex -translate-y-1/2 gap-0.5">{actions}</div> : null}
  </div>;
  return <div className="relative @container">
    <Link href={href} className={`group flex h-full min-h-28 flex-col rounded-2xl border p-4 transition hover:shadow-sm ${surface}`}>
      <span className={`flex flex-col items-start gap-2 @xs:flex-row @xs:gap-3 ${actions ? "@xs:pr-24" : ""}`}>
        <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${tone}`}><Icon className="size-5" /></span>
        <span className="min-w-0 max-w-full text-base font-semibold leading-snug group-hover:underline group-hover:underline-offset-2 line-clamp-2 break-words @xs:pt-2">{title}</span>
      </span>
      {description ? <span className="mt-2 line-clamp-2 text-sm leading-snug text-zinc-600">{description}</span> : null}
      <span className="mt-auto block pt-3 text-xs text-zinc-500">{detail}</span>
    </Link>
    {actions ? <div className="absolute right-2 top-2 flex gap-0.5">{actions}</div> : null}
  </div>;
}

/** An empty level, with what to do about it. */
export function BankEmpty({ icon: Icon, text }: { icon: LucideIcon; text: string }) {
  return <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-4 py-12 text-center text-sm text-zinc-500">
    <Icon className="mx-auto mb-2 size-8 text-zinc-300" />{text}
  </div>;
}

export const tileGrid = "grid grid-cols-2 gap-3 sm:grid-cols-3";
/** Full-width rows on phones (subjects): one per line, short enough that most fit on one screen. */
export const rowTileGrid = "grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3";
/** Cards with a description need the width: one per row on phones. */
export const wideTileGrid = "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3";
