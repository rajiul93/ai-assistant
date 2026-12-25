import type { Track } from "@/lib/tracks";

/**
 * What a plan (or the free week) gives, feature by feature, for the Plans page (owner, 2026-12-16:
 * "সব ফিচার খোলা" alone told nobody what they get). Grouped in the order a student uses the app,
 * shown as steps. Audited against the code on 2026-12-16 — keep it true when a feature changes:
 * - `ai`: the feature calls OpenAI, so it works only while a track is open (`checkAi`).
 * - `soon`: the page exists but is empty for now (admission content) — said plainly, never sold
 *   as ready.
 * Staff-only tools (voice, bank upload, vocabulary AI fill) are left out: customers can't use them.
 */
export type PlanFeature = { title: string; detail: string; ai?: boolean; soon?: boolean };
export type PlanFeatureGroup = { title: string; summary: string; items: PlanFeature[] };

const planning: PlanFeatureGroup = {
  title: "পড়ার পরিকল্পনা ও সময়",
  summary: "কী পড়বে, কখন পড়বে, কতটা হলো",
  items: [
    { title: "Study Plan", detail: "প্রস্তুতির শেষ তারিখ আর বয়সসীমা দিলে Home-এ দিন গোনা চলে — কত দিন বাকি সবসময় চোখের সামনে।" },
    { title: "নিজের Subject → Topic গাছ", detail: "নিজের মতো বিষয় আর অধ্যায় সাজাও; নোট, প্রশ্ন, confusion সব সেখানেই জমা হয়।" },
    { title: "Tasks ও Revision", detail: "দিনের কাজ লিখে রাখো, শেষ হলে টিক দাও; পড়া জিনিস আবার ঝালিয়ে নেওয়ার তালিকা আলাদা ট্যাবে।" },
    { title: "Study timer", detail: "বিষয় বেছে টাইমার চালাও। ফোন ও কম্পিউটারে একটাই টাইমার, আর Medhabi BD থেকে সরে গেলে নিজে থেকে থেমে যায় — শুধু আসল পড়ার সময় গোনা হয়।" },
    { title: "Progress", detail: "দিনে, সপ্তাহে, বিষয় ধরে কত ঘণ্টা পড়লে আর পরীক্ষায় কেমন করলে — এক পাতায়।" },
  ],
};

const notes: PlanFeatureGroup = {
  title: "নোট",
  summary: "নিজের নোট, AI দিয়ে আরও ভালো",
  items: [
    { title: "Rich text নোট", detail: "হেডিং, তালিকা, রং, অঙ্কের সূত্র ($…$) সহ নোট লেখো; বিষয় আর task-এর সাথে জুড়ে রাখো।" },
    { title: "AI দিয়ে নোট লেখা ও গুছানো", detail: "AI-কে বলো কী যোগ বা ঠিক করতে হবে — সে শুধু দরকারি জায়গা বদলায়, পছন্দ না হলে undo।", ai: true },
    { title: "বইয়ের পাতার ছবি থেকে নোট", detail: "একসাথে ৫টা পর্যন্ত ছবি দাও; AI লেখা হুবহু পড়ে নোট বানিয়ে দেয়।", ai: true },
    { title: "নোট থেকে MCQ", detail: "একটা নোট থেকে ৫০টা পর্যন্ত MCQ বানাও; উত্তর দেখে approve করলে Preliminary set হয়ে যায়।", ai: true },
  ],
};

const questions: PlanFeatureGroup = {
  title: "প্রশ্ন বানানো ও পরীক্ষা",
  summary: "নিজের প্রশ্নের set, পরীক্ষা, ফলাফল",
  items: [
    { title: "Preliminary (MCQ) set", detail: "বই বা গাইডের পাতার ছবি দাও — AI প্রশ্ন পড়ে, বানান মিলিয়ে set বানায়। লেখা paste করেও হয়; দুই set মেলালে একই প্রশ্ন দুবার আসে না।", ai: true },
    { title: "পরীক্ষা ও ফলাফল", detail: "ঘড়ি ধরে পরীক্ষা দাও (প্রশ্নপ্রতি ৩০ সেকেন্ড); পরীক্ষার সময় উত্তর লুকানো থাকে, শেষে নম্বর আর কোনটা ভুল হলো।" },
    { title: "AI দিয়ে সমাধান ও ব্যাখ্যা", detail: "নিজের set-এর প্রতিটা প্রশ্নের সমাধান, মূল কথা, অন্য option কেন ভুল আর মনে রাখার কৌশল — এক ক্লিকে।", ai: true },
    { title: "পড়া শেষ চিহ্ন", detail: "পড়ার সময় প্রশ্ন ধরে টিক দাও; কতটা বাকি তার বার, না-পড়াগুলো থেকে আবার শুরু।" },
    { title: "প্রশ্নপত্র ও PDF", detail: "যেকোনো set থেকে প্রশ্ন বেছে নিজের প্রশ্নপত্র বানাও, উত্তরপত্রসহ PDF করে প্রিন্ট করো।" },
    { title: "Short Question (লিখিত)", detail: "ছবি বা লেখা থেকে AI লিখিত প্রশ্নের set বানায়; নিজে উত্তর মিলিয়ে নম্বর দাও।", ai: true },
  ],
};

const jobContent: PlanFeatureGroup = {
  title: "চাকরির প্রস্তুতি",
  summary: "প্রশ্ন ব্যাংক আর আবেদনের হিসাব",
  items: [
    { title: "প্রশ্ন ব্যাংক — জেনারেল", detail: "বিষয় → অধ্যায় ধরে লেখা (article), MCQ আর লিখিত প্রশ্ন, সমাধান ও ব্যাখ্যাসহ — সব খোলা।" },
    { title: "বিগত সালের প্রশ্ন", detail: "BCS, প্রাইমারি, ১১–২০ গ্রেডসহ নানা পরীক্ষার আগের বছরের প্রশ্ন, বছর ধরে সাজানো, সমাধানসহ।" },
    { title: "প্রশ্ন ব্যাংক থেকে Preliminary-তে", detail: "অধ্যায়ের MCQ বা পুরো set নিজের Preliminary-তে নিয়ে পরীক্ষা দাও (একসাথে ২টা; ৬০% পেলে পরেরটা)। কোন প্রশ্ন কতবার নিয়েছ, দেখা যায়।" },
    { title: "Jobs — আবেদনের হিসাব", detail: "কোথায় আবেদন করলে, শেষ তারিখ, পরীক্ষার দিন — সব এক জায়গায়; প্রতিদিন চাকরির খবরের লিংক মনে করিয়ে দেয়।" },
    { title: "আবেদনের কপি থেকে তথ্য", detail: "আবেদনের কপির ছবি বা PDF দাও — AI ফর্মের ঘরগুলো নিজে ভরে দেয়।", ai: true },
  ],
};

const admissionContent: PlanFeatureGroup = {
  title: "অ্যাডমিশন প্রস্তুতি",
  summary: "ভার্সিটি ভর্তির জন্য আলাদা অংশ",
  items: [
    { title: "বিষয়ভিত্তিক পড়া", detail: "সাধারণ জ্ঞান, বাংলা, ইংরেজি — অধ্যায় ধরে লেখা, MCQ আর লিখিত প্রশ্ন।", soon: true },
    { title: "বিগত সালের প্রশ্ন", detail: "বিভিন্ন ভার্সিটির আগের বছরের ভর্তি প্রশ্ন, সমাধানসহ; Preliminary-তে নিয়ে পরীক্ষা।", soon: true },
    { title: "মডেল টেস্ট", detail: "আসল পরীক্ষার মতো সময় ধরে মডেল টেস্ট।", soon: true },
    { title: "অ্যাডমিশন — আবেদনের হিসাব", detail: "কোন ভার্সিটিতে আবেদন করলে, তারিখ আর নিজের নোট।", soon: true },
  ],
};

const weakSpots: PlanFeatureGroup = {
  title: "দুর্বল জায়গা ঠিক করা",
  summary: "Confusion, vocabulary, typing",
  items: [
    { title: "Confusion", detail: "যা গুলিয়ে যায় লিখে রাখো (ছবি দিলে AI লেখা তুলে দেয়), পরিষ্কার হলে সমাধানসহ 'Clear' করো।", ai: true },
    { title: "Vocabulary", detail: "Verb-এর রূপ, এক/বহুবচন, prefix/suffix — শব্দের বাংলা ব্যাখ্যা আর ৬টা উদাহরণ বাক্য, 🔊 উচ্চারণ।" },
    { title: "Vocabulary পরীক্ষা", detail: "শেখা শব্দের flashcard আর তিন রকম পরীক্ষা; ভুলগুলো আলাদা তালিকায় ফিরে আসে।" },
    { title: "Typing Lab", detail: "বিজয় কিবোর্ডে বাংলা টাইপিং অনুশীলন, কিবোর্ড গাইডসহ — চাকরির টাইপিং টেস্টের জন্য।" },
  ],
};

const assistant: PlanFeatureGroup = {
  title: "AI সহকারী",
  summary: "পেইড AI — পড়ার দরকারি কাজে সাহায্য",
  items: [
    { title: "যেকোনো প্রশ্ন", detail: "পড়ার যেকোনো প্রশ্ন বাংলা বা ইংরেজিতে; তথ্যের প্রশ্নে AI ইন্টারনেটে মিলিয়ে উত্তর দেয়, নিশ্চিত না হলে বলে।", ai: true },
    { title: "ছবি বা PDF দেখিয়ে বোঝা", detail: "বইয়ের পাতা বা প্রশ্নের ছবি দিয়ে জিজ্ঞেস করো — বুঝিয়ে দেয়।", ai: true },
    { title: "কথায় কাজ", detail: "\"কাল ৮টায় গণিত task দাও\", \"৪৫ মিনিট টাইমার চালাও\", \"এটা নোট করে রাখো\" — AI নিজে করে দেয়, তুমি শুধু হ্যাঁ বলো।", ai: true },
    { title: "নিজের পড়ার হিসাব", detail: "\"এ সপ্তাহে কত পড়লাম?\" — তোমার নিজের তথ্য দেখে উত্তর।", ai: true },
    { title: "ছবি আঁকা", detail: "চিত্র, ডায়াগ্রাম বা ছবি বানিয়ে দিতে বলো।", ai: true },
  ],
};

const more: PlanFeatureGroup = {
  title: "আরও যা পাবে",
  summary: "ভিডিও, বন্ধু, অ্যাকাউন্ট",
  items: [
    { title: "ভিডিও লাইব্রেরি", detail: "YouTube ক্লাসের লিংক রাখো, অ্যাপের ভেতরেই দেখো, অন্য ভিডিওতে চলে যাওয়ার ঝামেলা নেই — যত খুশি (plan ছাড়া ৫টা)।" },
    { title: "বন্ধু, শেয়ার ও চ্যাট", detail: "বন্ধুকে নোট, task, প্রশ্নের set পাঠাও; একা বা ৩–২০ জনের গ্রুপে চ্যাট।" },
    { title: "দুই ডিভাইস", detail: "একই অ্যাকাউন্ট ফোন আর কম্পিউটারে একসাথে।" },
    { title: "দ্রুত শর্টকাট", detail: "ফোনে ভাসমান বোতামে নিজের পছন্দের ৫টা পাতা বা টুল — ক্যালকুলেটর, লসাগু/গসাগু, রাফ খাতা, ক্যালেন্ডার।" },
  ],
};

/** The groups, in order, for a track's Plans page. */
export function planFeatures(track: Track): PlanFeatureGroup[] {
  return [planning, notes, questions, track === "JOB" ? jobContent : admissionContent, weakSpots, assistant, more];
}

/** How many features a plan opens (ready ones only), for the card's line. */
export const readyFeatureCount = (track: Track) => planFeatures(track).reduce((sum, group) => sum + group.items.filter((item) => !item.soon).length, 0);
