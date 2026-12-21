import {
  Calculator,
  CalendarDays,
  Divide,
  PencilLine,
  Contact,
  BookOpen,
  BookOpenText,
  History,
  FileClock,
  Timer,
  University,
  BriefcaseBusiness,
  CalendarClock,
  CircleHelp,
  ClipboardCheck,
  CreditCard,
  Gauge,
  HandCoins,
  Keyboard,
  Languages,
  LayoutDashboard,
  LayoutTemplate,
  Library,
  LibraryBig,
  ListTodo,
  MessageCircle,
  MessageSquareText,
  MonitorPlay,
  NotebookPen,
  Receipt,
  Settings,
  Share2,
  TrendingUp,
  UserRound,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import type { StaffPermission } from "@/lib/staff";
import { confusionHref, type Track } from "@/lib/tracks";

/** The quick tools that open as a dialog over any page (calendar-sheet.tsx and friends). */
export type ToolId = "calculator" | "calendar" | "lcm" | "scratch";

/** Every signed-in page, for the sidebar, the phone "More" sheet and the page search. A `tool` entry is no page: it opens that tool's dialog. */
export type NavLink = { href: string; label: string; short: string; icon: LucideIcon; tool?: ToolId };

export const links: NavLink[] = [
  { href: "/dashboard", label: "Home", short: "Home", icon: LayoutDashboard },
  { href: "/tasks", label: "Tasks", short: "Tasks", icon: ListTodo },
  { href: "/subjects", label: "Subjects", short: "Subjects", icon: BookOpen },
  { href: "/progress", label: "Progress", short: "Progress", icon: TrendingUp },
  { href: "/plan", label: "Study Plan", short: "Plan", icon: CalendarClock },
  { href: "/notes", label: "Notes", short: "Notes", icon: NotebookPen },
  { href: "/preliminary", label: "Preliminary", short: "Preliminary", icon: ClipboardCheck },
  { href: "/short-questions", label: "Short Question", short: "Short Q", icon: MessageSquareText },
  // The job bank's two halves are menu items of their own (owner, 2026-12-16); /question-bank
  // itself stays as the page that links both.
  { href: "/question-bank/general", label: "বিষয়ভিত্তিক পড়া", short: "বিষয়ভিত্তিক", icon: Library },
  { href: "/question-bank/previous", label: "বিগত সালের প্রশ্ন", short: "বিগত প্রশ্ন", icon: History },
  { href: "/model-tests", label: "মডেল টেস্ট", short: "মডেল টেস্ট", icon: Timer },
  // One page, filtered by track (owner, 2026-12-21): a link per track, so only one is ever active.
  { href: confusionHref("JOB"), label: "Confusion (চাকরি)", short: "Confusion", icon: CircleHelp },
  { href: confusionHref("ADMISSION"), label: "Confusion (অ্যাডমিশন)", short: "Confusion", icon: CircleHelp },
  { href: "/videos", label: "ভিডিও", short: "ভিডিও", icon: MonitorPlay },
  { href: "/vocabulary", label: "Vocabulary", short: "Vocabulary", icon: Languages },
  { href: "/typing", label: "Typing Lab", short: "Typing", icon: Keyboard },
  { href: "/messages", label: "Messages", short: "Messages", icon: MessageCircle },
  { href: "/jobs", label: "Jobs", short: "Jobs", icon: BriefcaseBusiness },
  { href: "/admission/subjects", label: "বিষয়ভিত্তিক পড়া", short: "বিষয়ভিত্তিক", icon: BookOpenText },
  { href: "/admission/past-questions", label: "বিগত সালের প্রশ্ন", short: "বিগত প্রশ্ন", icon: FileClock },
  { href: "/admission/model-tests", label: "মডেল টেস্ট", short: "মডেল টেস্ট", icon: Timer },
  { href: "/admission/applications", label: "অ্যাডমিশন", short: "অ্যাডমিশন", icon: University },
  { href: "/usage", label: "AI Usage", short: "AI Usage", icon: Gauge },
  { href: "/billing", label: "Plans", short: "Plans", icon: CreditCard },
  { href: "/affiliate", label: "রেফার করে আয়", short: "রেফার করে আয়", icon: Share2 },
  { href: "/profile", label: "Profile", short: "Profile", icon: UserRound },
  { href: "/settings", label: "সেটিংস", short: "সেটিংস", icon: Settings },
];

/**
 * The four quick tools in the "টুলস" group too (owner, 2026-12-17), not only on the floating dock.
 * They open their dialog in place; `href` is only a key (for colours and React keys).
 */
export const TOOL_LINKS: NavLink[] = [
  { href: "#tool-calendar", label: "ক্যালেন্ডার", short: "ক্যালেন্ডার", icon: CalendarDays, tool: "calendar" },
  { href: "#tool-calculator", label: "ক্যালকুলেটর", short: "ক্যালকুলেটর", icon: Calculator, tool: "calculator" },
  { href: "#tool-lcm", label: "লসাগু / গসাগু", short: "লসাগু/গসাগু", icon: Divide, tool: "lcm" },
  { href: "#tool-scratch", label: "রাফ খাতা", short: "রাফ খাতা", icon: PencilLine, tool: "scratch" },
];

/** Opens a quick tool's dialog (each sheet listens through `onOpenTool` in tool-dock.tsx). */
export const OPEN_TOOL_EVENT = "prep:open-tool";
export const openTool = (tool: ToolId) => window.dispatchEvent(new CustomEvent(OPEN_TOOL_EVENT, { detail: tool }));

/** Pages that belong to one study track (src/lib/tracks.ts); every other page is shared. */
const TRACK_OF: Record<string, Track> = {
  "/question-bank/general": "JOB",
  "/question-bank/previous": "JOB",
  "/model-tests": "JOB",
  "/jobs": "JOB",
  [confusionHref("JOB")]: "JOB",
  [confusionHref("ADMISSION")]: "ADMISSION",
  "/admission/subjects": "ADMISSION",
  "/admission/past-questions": "ADMISSION",
  "/admission/model-tests": "ADMISSION",
  "/admission/applications": "ADMISSION",
};

/** The pages a user with these tracks sees in the menus (a track's pages only with that track). */
export const linksFor = (tracks: readonly Track[]) => links.filter((link) => !TRACK_OF[link.href] || tracks.includes(TRACK_OF[link.href]));

export const billingAdminLink: NavLink = { href: "/admin/billing", label: "Billing", short: "Billing", icon: Receipt };
export const staffLink: NavLink = { href: "/admin/staff", label: "Staff", short: "Staff", icon: UsersRound };
export const customersLink: NavLink = { href: "/admin/customers", label: "Customers", short: "Customers", icon: Contact };
export const bankUploadLink: NavLink = { href: "/admin/question-bank", label: "Bank upload", short: "Bank upload", icon: LibraryBig };
export const affiliatesAdminLink: NavLink = { href: "/admin/affiliates", label: "Affiliates", short: "Affiliates", icon: HandCoins };
export const contentAdminLink: NavLink = { href: "/admin/content", label: "Content management", short: "Content", icon: LayoutTemplate };

/** The admin pages this user may open, from their staff permissions (src/lib/staff.ts). */
export const adminLinksFor = (permissions: readonly StaffPermission[]) => [
  ...(permissions.includes("billing") ? [billingAdminLink, affiliatesAdminLink] : []),
  ...(permissions.includes("customers") ? [customersLink] : []),
  ...(permissions.includes("staff") ? [staffLink] : []),
  ...(permissions.includes("question_bank") ? [bankUploadLink] : []),
  ...(permissions.includes("content") ? [contentAdminLink] : []),
];

/** Bangla and English words people search pages by, beyond the label. */
export const searchWords: Record<string, string> = {
  "/dashboard": "home হোম ড্যাশবোর্ড",
  "/tasks": "task টাস্ক কাজ timer টাইমার",
  "/subjects": "subject বিষয় সাবজেক্ট topic",
  "/progress": "progress প্রগতি অগ্রগতি",
  "/plan": "study plan স্টাডি প্ল্যান পরিকল্পনা বয়স age",
  "/notes": "notes নোট নোটস",
  "/preliminary": "preliminary প্রিলিমিনারি mcq এমসিকিউ model test মডেল টেস্ট exam",
  "/short-questions": "short question শর্ট প্রশ্ন লিখিত",
  "/question-bank/general": "question bank প্রশ্ন ব্যাংক general জেনারেল বিষয়ভিত্তিক পড়া subject বিষয় chapter অধ্যায় চাকরি job",
  "/question-bank/previous": "question bank প্রশ্ন ব্যাংক বিগত সালের প্রশ্ন past question bcs বিসিএস প্রাইমারি চাকরি job",
  "/model-tests": "model test মডেল টেস্ট exam পরীক্ষা চাকরি job",
  [confusionHref("JOB")]: "confusion কনফিউশন চাকরি job",
  [confusionHref("ADMISSION")]: "confusion কনফিউশন অ্যাডমিশন ভর্তি admission",
  "/videos": "video ভিডিও youtube ইউটিউব class ক্লাস lecture লেকচার",
  "/vocabulary": "vocabulary ভোকাবুলারি শব্দ verb",
  "/typing": "typing টাইপিং",
  "/messages": "messages মেসেজ friend বন্ধু chat চ্যাট group গ্রুপ",
  "/jobs": "jobs জব চাকরি application আবেদন",
  "/usage": "ai usage token টোকেন",
  "/billing": "plans billing প্ল্যান কেনা package প্যাকেজ",
  "/affiliate": "refer earn রেফার আয় affiliate অ্যাফিলিয়েট refer রেফার link লিংক commission কমিশন আয়",
  "/profile": "profile প্রোফাইল নাম phone ফোন",
  "/settings": "settings সেটিংস shortcut শর্টকাট quick দ্রুত dock বোতাম",
  "/admission/subjects": "admission অ্যাডমিশন ভর্তি subject বিষয় জিকে gk বাংলা ইংলিশ english",
  "/admission/past-questions": "admission অ্যাডমিশন ভর্তি বিগত সালের প্রশ্ন past question",
  "/admission/model-tests": "admission অ্যাডমিশন ভর্তি model test মডেল টেস্ট exam পরীক্ষা",
  "/admission/applications": "admission অ্যাডমিশন ভর্তি আবেদন application university ভার্সিটি বিশ্ববিদ্যালয়",
};

/** Each page's own colour (a gradient), the same in the sidebar and the phone "More" sheet. */
const TONES: Record<string, string> = {
  "/dashboard": "from-blue-400 to-blue-600",
  "/tasks": "from-indigo-400 to-blue-600",
  "/notes": "from-orange-400 to-amber-500",
  "/jobs": "from-teal-400 to-emerald-600",
  "/subjects": "from-sky-400 to-blue-600",
  "/progress": "from-emerald-400 to-teal-600",
  "/plan": "from-violet-400 to-purple-600",
  "/videos": "from-rose-400 to-red-500",
  "/typing": "from-slate-500 to-slate-700",
  "/preliminary": "from-blue-400 to-indigo-600",
  "/short-questions": "from-cyan-400 to-sky-600",
  "/question-bank/general": "from-indigo-400 to-violet-600",
  "/question-bank/previous": "from-amber-400 to-orange-500",
  "/model-tests": "from-indigo-400 to-violet-700",
  [confusionHref("JOB")]: "from-fuchsia-400 to-pink-600",
  [confusionHref("ADMISSION")]: "from-fuchsia-400 to-pink-600",
  "/vocabulary": "from-lime-400 to-green-600",
  "/messages": "from-blue-500 to-indigo-600",
  "/usage": "from-orange-400 to-amber-600",
  "/billing": "from-yellow-400 to-amber-500",
  "/affiliate": "from-emerald-400 to-teal-600",
  "/profile": "from-slate-400 to-slate-600",
  "/settings": "from-zinc-400 to-slate-600",
  "/admission/subjects": "from-violet-400 to-indigo-600",
  "/admission/past-questions": "from-purple-400 to-fuchsia-600",
  "/admission/model-tests": "from-indigo-400 to-violet-700",
  "/admission/applications": "from-teal-400 to-emerald-600",
  "/admin/billing": "from-emerald-500 to-green-700",
  "/admin/customers": "from-pink-400 to-rose-600",
  "/admin/staff": "from-indigo-400 to-violet-600",
  "/admin/question-bank": "from-orange-400 to-red-500",
  "/admin/affiliates": "from-teal-400 to-cyan-600",
  "/admin/content": "from-sky-400 to-blue-600",
  "#tool-calendar": "from-emerald-400 to-teal-600",
  "#tool-calculator": "from-[#3f6ef3] to-[#7f9cfa]",
  "#tool-lcm": "from-amber-400 to-orange-500",
  "#tool-scratch": "from-rose-400 to-pink-600",
};

export const toneOf = (href: string) => TONES[href] ?? "from-blue-400 to-blue-600";

/**
 * Pages in groups (owner, 2026-12-16): each study track has its own group, shown only to users
 * with that track (see groupsFor), and comes first; then "টুলস", everything the user works with
 * themselves (owner: track groups before tools, in the menus and on Home); the phone tab
 * bar also holds Home, Tasks and Notes, which the sheet leaves out. Account pages are separate.
 */
export const NAV_GROUPS: Array<{ title: string; hrefs: string[]; track?: Track }> = [
  // Confusion sits in both groups (owner, 2026-12-16), each opening the page on its own track's
  // entries. A group shows only to users with its track.
  { title: "চাকরির পড়াশোনা", track: "JOB", hrefs: ["/question-bank/general", "/question-bank/previous", "/model-tests", "/jobs", confusionHref("JOB")] },
  { title: "অ্যাডমিশন", track: "ADMISSION", hrefs: ["/admission/subjects", "/admission/past-questions", "/admission/model-tests", "/admission/applications", confusionHref("ADMISSION")] },
  { title: "টুলস", hrefs: ["/tasks", "/notes", "/subjects", "/plan", "/progress", "/preliminary", "/short-questions", "/vocabulary", "/typing", "/videos"] },
  { title: "আরো", hrefs: ["/messages"] },
];

/**
 * The groups to show for these (already track-filtered) links: a track's group only when the
 * user has that track — known by one of its own pages being in the list.
 */
export const groupsFor = (visible: readonly NavLink[]) =>
  NAV_GROUPS.filter((group) => !group.track || visible.some((link) => TRACK_OF[link.href] === group.track));

/** Account pages: on the phone they ride on the profile card, in the sidebar they are a group. */
export const ACCOUNT_LINKS = [
  { href: "/billing", label: "আমার প্ল্যান" },
  { href: "/usage", label: "AI ব্যবহার" },
  { href: "/affiliate", label: "রেফার করে আয়" },
  { href: "/settings", label: "সেটিংস" },
];
