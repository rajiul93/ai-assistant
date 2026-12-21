@AGENTS.md

# Prep — project guide (source of truth for AI-assisted work)

A Bangla-first study app for Bangladesh job-exam and (since 2026-12-16, being built) university-
admission candidates — two **study tracks**, see [docs/study-tracks-plan.md](docs/study-tracks-plan.md): tasks and study timer, notes, a
subject/topic tree, MCQ ("Preliminary") and short-question sets with exams, confusions, vocabulary,
a typing lab, job applications, an AI assistant with voice, and paid plans for AI access.

Keep this file accurate. A fresh session must be able to continue from it and the linked docs
alone. Record decisions and their reasons; don't restate code.

## Stack

- **Next.js 16.3.5** App Router, Turbopack. Route guard and session refresh: `src/proxy.ts` (Next 16
  calls middleware "proxy"). This Next has breaking changes: read `node_modules/next/dist/docs/`
  before using unfamiliar APIs (see `AGENTS.md`).
- React 19, TypeScript strict, Tailwind 4, Radix UI (`src/components/ui`), lucide icons, `sonner`
  toasts, `@tanstack/react-query`, zustand (`src/store`).
- **Prisma 6.19 + Neon Postgres** (`prisma/schema.prisma`, client in `src/lib/prisma.ts`).
- **Firebase Auth** (client SDK sign-in; firebase-admin on the server). AI via OpenAI
  (`src/server/assistant/ai.ts` `callAI`). **Gemini was removed** (owner, 2026-10-19; added
  2026-10-18): its code and the /usage switch are gone, but the `AiSettings` table (migration
  `20261102000000_ai_settings`, may hold an encrypted Gemini key) is still in the schema and the DB —
  unused; dropping it needs a migration (ask first). Voice and images are on OpenAI.
  A local AI (Ollama + Qwen3 8B on the owner's Mac, through an Electron app) was also tried and
  removed the same day: on a 16 GB M4 it wrote ~19 tokens/s and too many wrong facts.
- Deployed on **Vercel** (serverless). The production build runs `prisma migrate deploy`.

## Commands

| | |
|---|---|
| `pnpm dev` | dev server on :3000. **The owner usually runs it**; don't start a second one. Logs: `.next/dev/logs/next-development.log` |
| `pnpm typecheck` / `pnpm lint` | must pass before committing |
| `pnpm test` | vitest unit tests (pure logic, no DB) |
| `pnpm test:integration` | server actions end-to-end against the Neon **test branch** in `.env.test` (refuses to run without it, or if it equals `.env`) |
| `pnpm realtime` | the socket.io server (`realtime/server.mts`, :4000) next to `pnpm dev`; optional — see `realtime/README.md` |
| `npx prisma migrate deploy` | apply migrations (see Database rules) |
| `pnpm db:seed-vocabulary [--update]` | load the built-in vocabulary (idempotent) |

## Database rules (important — learned the hard way)

- **Dev and production share one Neon database.** Every DB write from a dev machine hits real data.
  **Ask the owner before any write** (migrations, seeds, scripts).
- **Never** run `prisma migrate dev`, `migrate reset`, `db push --force-reset` or anything using a
  shadow database: it once wiped the Neon DB.
- Migrations are **hand-written, idempotent SQL** (`IF NOT EXISTS`, `DO $$ … EXCEPTION WHEN
  duplicate_object …`). Generate the SQL offline with
  `prisma migrate diff --from-schema-datamodel <old.prisma> --to-schema-datamodel prisma/schema.prisma --script`
  (old = `git show HEAD:prisma/schema.prisma`), review it, then put it in
  `prisma/migrations/<timestamp>_<name>/migration.sql`. Prefer additive changes.
- After `prisma generate`, the running dev server keeps the **old client** (models missing →
  "Cannot read properties of undefined (reading 'findMany')" or "Unknown field"). **Restart dev.**
- Run migrations over Neon's **direct** host (the URL without `-pooler`): through the pooler,
  Prisma's advisory lock can stay stuck on a pooled connection (P1002, seen 2026-10-15).
- Stop the dev server before `pnpm add`; installing under a running `next dev` breaks pages.
- Integration tests use a **separate Neon branch** in `.env.test` (git-ignored), never `DATABASE_URL`.

## Git

- Work and commit on **`dev`**; the owner merges `dev` → `main` (a PR), or asks for it explicitly.
- Commit messages: conventional (`feat(scope): …`), a body explaining why.

## Conventions

- **Server actions** in `src/server/actions/*.ts` (`"use server"`): `requireUser()` → parse input
  with **zod** → authorization (ownership via `findFirst({ where: { id, userId } })`, roles via
  `src/server/roles.ts`) → Prisma (a `$transaction` when several rows must change together) →
  `revalidatePath`. Throw `userError("…")` (`src/lib/user-error.ts`) with a short Bangla message and
  show it with `errorMessage(error, fallback)` in the toast — **never `new Error` + `error.message`**:
  production hides a thrown message (React #441); `userError` carries it in the error's `digest`,
  which Next passes through. Zod errors whose first message is Bangla get the same digest.
- **Route handlers** (`src/app/api/*`) for AI calls, streams, uploads and polling GETs. They call
  `requireUser()` too and return JSON `{ error }` with a status code on failure.
- Shared server-only helpers in `src/server/*`; pure helpers usable on both sides in `src/lib/*`.
- **Light mode only** (owner's choice, 2026-10-15): no dark palette, `color-scheme: light` in
  `globals.css` and the viewport; don't add `dark:` styles.
- **Easy on the eyes** (owner, 2026-10-15): no pure white or near-black. `globals.css` overrides
  `--color-white` (soft paper `#fdfdfa`), the lightest and darkest zinc/slate shades, and the page
  background is `#f3f3ef`. Tune colours there, not per component.
- Floating UI on phones: one draggable dock (`ToolDock`: AI chat fixed first, then the user's own
  shortcuts — up to 5 tools or pages, `User.quickItems`, picked and drag-ordered on `/settings`,
  `src/lib/quick-items.ts`; owner, 2026-10-18; snaps to the left or right edge, height remembered) and the running study session as a chip in the top
  bar that opens a sheet (`SessionBar variant="chip"`; desktop keeps the bottom bar).
- UI copy is **Bangla** (English for technical terms). Mobile first: no horizontal page scroll; wide
  tables scroll inside their own container.
- Comments explain *why* or a non-obvious rule; JSDoc on exported functions in that style.
- Rich text (notes) is sanitized with `sanitizeNoteHtml` on save; never render user HTML otherwise.
- Math in text is `$…$` rendered by `MathText` (`src/components/math-text.tsx`), which also draws
  `<u>…</u>` as underline (used for "underlined word" questions).

## Auth and roles

- `src/lib/auth.ts`: `getCurrentUser()` verifies the Firebase ID-token cookie (cached per request
  and up to 5 minutes); `requireUser()` redirects to `/login`, or to `/blocked` when
  `User.status = BLOCKED` (read fresh).
- **Two devices at most** (owner, 2026-10-15): each signed-in browser is a `UserDevice` (id in the
  httpOnly `prep_device` cookie, `src/server/devices.ts`). A third sign-in gets 409 `DEVICE_LIMIT`
  with the other two, and the login screen lets the user remove one. `requireUser` checks the device
  every request; a missing/removed one goes to `/api/auth/device` (registers old sessions, or signs
  out with `/login?device=removed|limit`). Sign-out removes only this device and no longer revokes the
  account's refresh tokens (that signed the other device out too). Unused 30 days → no longer counts.
- **One study timer across devices**: `ActiveTimer` (one row per user, `src/server/actions/timer.ts`)
  synced by `TimerSync` (claim on start — if another device's timer runs, that one is shown instead;
  pause/resume/stop passed on). Changes are pushed as a socket.io `timer` event (needs the realtime
  server, `REALTIME_URL`), else polled — every 30 s while a timer runs, every 2 min when none does —
  and at once whenever Prep comes back into view (2026-12-16, was every 10 s). Rules: while a local change is saving
  — and for any reading that began before it — server readings are ignored (a mid-save poll used to
  bring a stopped timer back); the server decides on open, so a timer stopped elsewhere while this
  device was closed stops here too (only a start that never reached the server, or a timer from before
  sharing — `prep:timer-synced` — is sent again). The local zustand store still ticks.
- **Paused while away from Prep** (owner, 2026-10-23; same rule on phone, tablet and computer): the
  moment Prep is hidden (another tab or app, phone locked, tab closed) the timer pauses, and it runs
  again when Prep is seen again, without the time away (`TimerAwayPause`, `src/lib/timer-away.ts`).
  Only the browser that started or last resumed the running stretch pauses it (`markOwner` in the
  store's `start`/`resume`), so glancing at Prep on a phone never stops the laptop's timer.
- Roles (owner, 2026-12-16): `USER`; `ADMIN` = staff who use the app with full access (both
  tracks, AI, every exam, voice) but see **no admin pages**; `SUB_SUPER_ADMIN` = also every admin
  page (billing, affiliates, customers, question bank, vocabulary) **except Staff**; and one
  **super admin** fixed by email in `src/server/roles.ts` (`roleOf`, `isAdminUser` = any staff, read
  fresh from the DB). Migration `20261216020000_sub_super_admin` adds the enum value.
- Admin work is gated with `can(user, "…")` / `permissionsOf`: super admin = all, sub super admin =
  all but `staff`, ADMIN = only `bank_general` (owner, 2026-12-20: admins add and edit the
  subject-wise study bank — General subjects, chapters, articles, MCQs, short questions, uploads,
  paste, AI clean-up/solutions — like the super admin, but no admin page and no past-year sets;
  shared question tools check per question in `src/server/bank-editor.ts`), users none. A
  `DATA_ENTRY` enum value was added the same day by mistake (migration
  `20261218000000_data_entry_role`, applied); it is unused and treated like ADMIN. `User.staffPermissions` is **no longer read** (the per-person
  permission chips of 2026-10-15 were replaced by the role). `/admin/staff` and every role change:
  super admin only (`src/server/actions/staff.ts`). Customer controls (block, AI pause, cancel) are
  on `/admin/customers` (`customers`; staff targets: super admin only). The all-users AI usage view
  on /usage needs `customers` too. Phone numbers and phone search stay super-admin only. Prices and
  the OpenAI balance: super admin only.
- AI access (since 2026-12-16): `checkAi(user)` (`src/server/ai-access.ts`) passes while any of the
  user's study tracks is open — its 7-day trial or a paid track plan. No per-day limit in the code
  yet, but the owner wants one (2026-12-16; size not decided) — never promise "no limit" in copy. Paid features in general: `hasPremium` = any open track; job-bank
  content: the JOB track open. Details: [docs/study-tracks-plan.md](docs/study-tracks-plan.md).
- **Right over fast for facts** (owner, 2026-10-16: the AI gave many wrong facts). The quick intent
  call marks fact questions `lookup` (empty reply); `answer(…, { careful })` then answers with
  `reasoning: "medium"` + web search (75 s; without search, medium and streamed) and an accuracy rule
  (check names/years/numbers, say when unsure, one-line source). Chat/advice stays on the fast path.
  `callAI`'s `reasoning` option is also used by vocabulary explanations (medium) and note quizzes
  (low, a batch job inside 60 s).
- **AI solutions, kept cheap** (owner, 2026-10-18, cut down 2026-10-19): `src/server/solution-writer.ts`
  writes Quill HTML — the solution, and a short explanation in `<h3>` parts (মূল কথা, অন্য option,
  মনে রাখার কৌশল) — for the Question Bank (`/api/question-bank/solve`, staff) and the user's own
  Preliminary sets (`/api/preliminary/solve`: own set, not in Testing, `premiumForSet`; "AI দিয়ে সমাধান ও ব্যাখ্যা লেখো" bar with undo, `restoreSolutions`). Low
  reasoning, 4 questions a call (two calls at a time), web search only when `needsLookup` sees years
  or history. Why: the earlier book page (6 parts, search + medium reasoning, one per call) cost
  ~17k tokens a question — 2.8M tokens on 18 Oct, mostly search results read as input. Search's
  inline sources are stripped (`stripCitations`). Solution columns hold plain text (older) or HTML:
  `src/lib/solution-html.ts` shows both (`BookText`), `cleanSolution` sanitizes on save, staff edit
  them in Quill, and the beautify route leaves HTML ones alone. Limit `SOLUTION_MAX` (20 000).
- **No AI without a plan**: every OpenAI call goes through `checkAi` first (no open track, expired
  or paused → refused; admins always pass). Audited 2026-10-13: 14 entry points, all gated.
- **Voice is admin-only** (mic, speech-to-text, read-aloud, voice chat, voice forms — including the
  browser's own recognizer and voice). One exception (owner, 2026-10-15): the 🔊 next to vocabulary
  words (`src/lib/pronounce.ts`, browser speechSynthesis, no AI) is free for everyone. `src/lib/voice-access.ts` is switched on by `AppShell` for
  admins only, and `/api/speech`, `/api/transcribe`, `/api/transcribe/live` check `isAdminUser`.
- Solutions/explanations need a running plan (admins always): `hasPremium` / `gateNotes` in
  `src/server/premium.ts`. Also paid: AI note writing (`writeNoteWithAi` in `src/server/note-writer.ts`:
  the AI sees the note as numbered blocks and returns only edits — replace / insert after / delete —
  applied by `src/lib/note-blocks.ts`; rewriting a long note in full timed out. Shown with undo; up to 5 reference photos are each read word for word by
  `/api/notes/read-image` — one per request, large enough for Bangla print, counted as one scan via a
  shared `batch` ref — and the note is then rewritten from their text with medium reasoning), Note → Preliminary (`generateQuizFromNote`, up to 50: over 20 the note is split into parts asked in parallel; AI drafts MCQs,
  the dialog shows every answer, saved only on approve) and vocabulary explanations. Question-bank content (and copies of bank sets) is per exam:
  `canOpenExam` (`src/server/pricing.ts`) / `premiumForSet`. Gate on the server, never only in the UI.
- Prices are never taken from the client: the client sends a `TrackPlan` id, the server reads its
  price, and the payment keeps a copy; only the super admin edits `TrackPlan` (Admin → Billing →
  Pricing). The old `AiTier` / `ExamTrack` / `PlanDuration` pricing is unused since 2026-12-16.

## Folder map

- `src/app/(app)/*`: signed-in pages (dashboard, tasks, notes, subjects, plan, progress, revisions,
  timer, preliminary, short-questions, confusions, vocabulary, typing, jobs, usage, billing, admin).
  The shell/nav is `src/components/app-shell.tsx` (sidebar on desktop; on phones Home, Tasks, "+", Notes, More — Jobs is under More since 2026-10-18; a once-a-day dialog, `JobsReminder`, shows the job links to check).
  Menu groups (2026-12-16, `NAV_GROUPS` in `src/components/nav-links.ts`): টুলস, চাকরির পড়াশোনা (JOB
  track), অ্যাডমিশন (ADMISSION track), আরো, অ্যাকাউন্ট; a track's group shows only to users with it.
  `src/app/welcome`: first screen after sign-in (pick a track, start the trial).
- `src/app/api/*`: route handlers (assistant, speech, transcribe, extract/spellcheck for question
  sets, vocabulary AI fill, …).
- `src/components/<feature>/*`: feature UI. `src/server/actions/*`: server actions per feature.
- `src/lib/*`: pure helpers (dates in `dayjs.ts` with `APP_TIMEZONE`, parsing for question sets,
  voice hooks, Bangla numbers…). `src/lib/vocabulary/*`: verb/noun/affix helpers.
- `prisma/`: schema, migrations, `seed-vocabulary.ts`. `docs/`: feature plans.

## Data model (overview — see `prisma/schema.prisma` for fields)

- `User` (firebaseUid, email, role, status, AI flags) owns almost everything (`onDelete: Cascade`).
- Study: `Subject` → `Topic` (tree, per user, `@@unique([userId, name])` on Subject), `Task`,
  `StudySession`, `StudyPlan`, `DailyPlanStart`, `Note` (+ `TaskNote` links).
  `StudyPlan.longTermDeadline` is legacy (owner removed "চূড়ান্ত লক্ষ্য" from the form, 2026-10-15): the
  column is NOT NULL, so saving mirrors `preparationDeadline` into it and nothing shows it. The
  dashboard countdown runs to the age limit (birth date given) or else to the preparation deadline;
  days left to the preparation deadline show on /plan and on the dashboard. Dropping the column
  needs a migration (ask first).
- Question sets: `QuestionSet` + `Question` + `TestAttempt` (Preliminary, MCQ);
  `ShortQuestionSet` + `ShortQuestion` + `ShortTestAttempt` (self-marked). Both use
  `QuestionSetStatus` TODO → DOING → TESTING → DONE; answers never reach the page during TESTING.
- Sets and confusions are filed under the owner's subject → topic tree: `subjectId` + optional
  `topicId` (a `Topic`; `QuestionSet.topicName` is the set's own name, not a topic). Boards filter by
  subject → topic (a topic includes its sub-topics; URL `?subject=&topic=`, logic in
  `src/lib/subject-filter.ts`); items with no (existing) subject show under **Other**.
- `StudyVideo` (per user): a saved YouTube video id + title/channel from oEmbed, optional subject;
  unique per user+video.
- `Confusion` (CONFUSION → CLEAR; `track` = JOB or ADMISSION, listed apart via `/confusions?track=`; old entries may have a free-text `topic`, kept for display). Jobs: `JobApplication`. Billing: `PlanPackage`, `Payment`,
  `Entitlement`, `AiUsage`.
- Question Bank (shared): `BankCategory` (3 built-ins tied to `BankExam`, + admin-added) →
  `BankSet` (section + name, `year`, `free`; `exam` mirrors the category) → `BankQuestion` (4–5
  options, solution, explanation, fingerprint; in a set **or** a chapter, `free` for chapters).
  General: `BankSubject` → `BankChapter` → `BankArticle` / `BankQuestion` / `BankShortQuestion`.
  A user's copy of a set is a normal `QuestionSet` with `bankSetId` (one per user per bank set); a
  chapter sent to Preliminary / Short Question is a plain new set each time. Preliminary `Question` allows 4–5 options and stores
  solution/explanation, hidden during a test like the answer.
- Vocabulary (shared, not per user): `VerbEntry`, `NounEntry`, `AffixEntry` — built-in rows come
  from the seed (no `userId`); admins add more; `VocabLearned` = per-user ticks.
- Affiliate: `AffiliateSettings` (one row), `User.affiliateCode/affiliateActive/referredById`,
  `AffiliateClick`, `AffiliateCommission` (one per payment), `AffiliatePayout`, `Payment.creditUsedBdt`.
- Collaboration: `FriendRequest` (history; one PENDING per pair via a partial unique index),
  `Friendship` (one row per pair, `userAId < userBId`), `ShareRequest` (frozen `payload`,
  `createdItemId` set once on accept; one PENDING per item+recipient), `Notification` (friend/share
  events only), `Conversation` (1:1, per-side `…LastReadAt`) + `Message` (plain text).
- Group chat: `ChatGroup` (outlives its creator) + `ChatGroupMember` (the row is the permission;
  leaving deletes it) + `GroupMessage` (TEXT or SYSTEM lines). `User.phone` is private
  (`+8801XXXXXXXXX`, only the user and the super admin's user list).

## Feature status

| Feature | Status | Notes |
|---|---|---|
| Core study app (tasks, notes, subjects, plan, timer, revisions, progress) | done | |
| Preliminary / Short Question sets (AI read from photos twice + spellcheck, paste, voice, merge without duplicates, exam, results) | done | |
| Confusions (photo → text) | done | Confusion + clarification are Quill rich text (math via the fx formula button, live preview) since 2026-10-14; older rows are plain text, shown via `toEditorHtml` |
| Vocabulary (verbs, persons, singular/plural, prefix/suffix; admin-only adding; per-user learned ticks) | done | data via `pnpm db:seed-vocabulary`. Mobile cards since 2026-10-15: 🔊 per word (free); "AI দিয়ে বোঝাও" (`/api/vocabulary/explain`, `vocabulary` permission) saves a Bangla `explanation` on the word; it opens on tap and only paid users (and staff) get the text — `gateExplanation` in the list actions (migration `20261024000000_vocab_explanation` applied) |
| Typing lab (Bijoy engine) | done | |
| **Vocabulary Done + exams** (a learned word leaves the lists for the Done tab: flashcards, three exams — drag the other form, drag the meaning, spelling — wrong answers wait in "ভুলগুলো"; sets of 50: a full set takes no more ticks until all three exams reach 80%, counted after it filled; home page bar) | **built 2026-10-18; migration `20261031000000_vocab_exams` (additive; existing ticks start in set 1) applied by the deploy 2026-10-18; not tried signed in** | Logic in `src/lib/vocabulary/exam.ts` (questions from the tables, no AI); status in `src/server/vocab-progress.ts`; `setLearned` enforces the lock; the person table is outside it. **Example sentences** (2026-10-18): 6 per word with Bangla (verb 2 per form, noun 3+3, affix 6 words) in `sentences` JSON (migration `20261101000000_vocab_sentences`), written by staff via `/api/vocabulary/sentences` (per word, or the bulk button), paid users read them (`gateExplanation`) |
| **Collaboration: friends, sharing, notifications, chat (socket.io)** | **built; awaiting integration run + two-browser check** | plan + decisions: [docs/collaboration-plan.md](docs/collaboration-plan.md) |
| ~~Subscription pricing~~ **replaced 2026-12-16 by track plans** (see Study tracks) — (System + AI tier + exam, "all exams" discount, durations, per-day AI limits, super-admin pricing panel, SSLCommerz beside bKash/Nagad) | **phase 1 built; migration applied 2026-10-14; Plans page/admin panel not yet tried signed in; SSLCommerz untested** | [docs/subscription-plan.md](docs/subscription-plan.md) — phases 2 (security) and 3 (mobile API) not started |
| **Video library** (`/videos`: paste a YouTube link, watch it in the app; free 5, a running plan no limit) | **built; migration applied (seen 2026-10-15)** | Player: youtube-nocookie embed, `rel=0`, our own cover while paused/ended (hides YouTube's "More videos" and end screen); title strip blocked so taps don't leave the app. Limit checked in `addVideo`; videos stay playable after a plan ends |
| **OpenAI balance on /usage** (super admin: dollars added, spent, left) | **built; migration applied 2026-10-15; needs `OPENAI_ADMIN_KEY`** | OpenAI has no API for the prepaid balance, so the owner enters top-ups (`AiCredit`); spending comes from OpenAI's Costs API (`src/server/openai-costs.ts`, admin key only, cached 5 min) from the earliest top-up; left = added − spent |
| **Customers page** (`/admin/customers`, `customers` permission; staff not listed: Paid now / আগে নিয়েছিল (plan ended) / Free (never bought), search, paging) | built 2026-10-15 | Groups come from `Entitlement.endsAt` (cancel sets it to the cancel time); shows phone, the plan(s) (running ones, or the last bought), total paid, plan end, last AI use. No schema change |
| **Staff page: roles** (`/admin/staff`, super admin only; old `/admin/users` redirects) | **roles built 2026-12-16 (Admin / Sub super admin, replacing per-person permissions); migration `20261216020000_sub_super_admin` runs with the deploy** | Existing ADMINs lose the admin pages until the super admin makes them sub super admin |
| **Device limit (2) + shared timer** | **built; migration `20261025000000_devices_and_shared_timer` applied 2026-10-15; not yet tried signed in on real devices** | see Auth and roles. Check: sign in on 2 browsers, a 3rd shows the chooser; start a timer on one, then switch to the other: it shows it as soon as it is in view (else within 2 min) |
| **Affiliate program** (`/affiliate`, `/admin/affiliates`; `?ref=CODE` links shared anywhere; commission on approved payments; every rule two-way, super admin picks) | **built 2026-10-17; migration `20261029000000_affiliate` applied; not tried signed in** | [docs/affiliate-plan.md](docs/affiliate-plan.md). Program starts **off** — turn it on at /admin/affiliates |
| **Question paper from picked questions** (Preliminary: "প্রশ্নপত্র বানাও" on the header and each card → tick questions from any set, title/date/short description → a new Todo set; `/preliminary/[id]/paper` shows the questions with an answer key column `1:A, 2:C`, hidden in Testing; "PDF download" prints the picked questions through the browser's Save as PDF and saves nothing) | **built 2026-10-20; migration `20261103000000_question_set_description` (additive) applied by the deploy; not tried signed in** | `createPaperSet` / `getPickableQuestions` / `getQuestionPaper` in `src/server/actions/preliminary.ts`, dialog `src/components/preliminary/paper-builder.tsx`. The picker gets no answers; they are copied on the server like merge (`previewPaperQuestions` reads them for the PDF). **react-pdf was tried and rejected** (owner, 2026-10-20): it breaks Bangla conjuncts and reph (স্ত্র, র্ক), drops √, and runs out of memory on fonts missing a glyph — so the PDF is `PrintPaper` (`src/components/preliminary/print-paper.tsx`, `#paper-print` rules in `globals.css`) |
| **"পড়া শেষ" marks in Doing** (Preliminary study view: tick per question or "এ পর্যন্ত সব", progress bar, "না-পড়া থেকে শুরু", only-unread filter, reset) | built 2026-10-20; migration `20261105000000_question_read` (`Question.readAt`, additive) applied 2026-10-20 | `setQuestionsRead` in `src/server/actions/preliminary.ts`; marks survive edits (matched by `questionKey`), not changeable in Testing |
| **Bank chapter: pick MCQs for Preliminary + sent count** ("বেছে পাঠাও" on a chapter's MCQ tab: tick questions, quick picks "নেওয়া হয়নি এমন সব / প্রথম ২০ / ৫০", one new set; each MCQ shows "Preliminary-তে N বার নেওয়া") | built 2026-10-28; migration `20261106000000_bank_question_takes` (new table, additive) applied by the deploy | Why: a whole chapter in one set was too big to sit as an exam (owner). `BankQuestionTake` counts sends per user (kept when sets are deleted); `sendChapterToPreliminary(chapterId, questionIds?)` records them, whole-chapter sends too. Past-year set sends are not counted; sends before 2026-10-28 aren't either |
| Bank chapter paste without AI | done 2026-10-20 | text in the dialog's pattern is read by `parsePastedMcqs` / `parsePastedShorts` (`src/lib/question-bank.ts`); otherwise the dialog names the questions that don't fit and uses AI only when the admin agrees |
| **Content management** (`/admin/content`, `content` permission: super + sub super admin): staff set links for everyone; first spot = a link button on Home's Today's Plan card, above Start Plan, opens in a new tab, hidden when empty or off | built 2026-12-17; migration `20261217000000_site_content` (new table `SiteContent`, key per spot) applied 2026-12-17; not tried signed in | spots listed in `CONTENT_SPOTS` (`src/server/site-content.ts`); only http(s) links accepted |
| Set audio (TTS MP3 per set on Cloudflare R2) | planned, not started | owner deferred it |
| **Study tracks: Job + Admission** (welcome screen after sign-in with four plan cards — 7 days free, 1/3/6 months; trial per track, all-inclusive; Plans page with a tab per track; super-admin prices per track; menus and Home by track — job: জেনারেল, বিগত সালের প্রশ্ন, Jobs, Confusion; admission: বিষয়ভিত্তিক পড়া, বিগত সালের প্রশ্ন, মডেল টেস্ট, অ্যাডমিশন, Confusion — track groups before টুলস) | **phases 1–2 built 2026-12-16 on `dev`, not committed; migrations `20261216000000_user_tracks` and `20261216010000_track_plans` applied 2026-12-16 (placeholder prices 299/799/1499); admission বিষয়ভিত্তিক পড়া shows the job track's General bank itself (shared, 2026-12-17); the other admission pages are empty "শীঘ্রই আসছে"; not tried signed in** | [docs/study-tracks-plan.md](docs/study-tracks-plan.md) — decisions, what's done (with files), gaps, next phases (after-trial free part, customer roles for staff, admission content) |
| **Question Bank v2** (two halves: **General** subject → chapter → Article / MCQ / Short Question, and **বিগত বছরের প্রশ্ন** category → year → set; free/paid per item; staff add, upload .xlsx or paste text that AI sorts per chapter, move — sets into chapters with an AI duplicate check — price; no plan: any 3 past-year sets to read, nothing to Preliminary; plan: 2 bank sets at a time per kind until 60%) | **built; migrations `20261026000000_question_bank_v2` (75 BCS + 91 grade sets backfilled, 51 without a year) and `20261027000000_bank_limits` applied 2026-10-16; not tried signed in** | [docs/question-bank-v2-plan.md](docs/question-bank-v2-plan.md) (v1: [docs/question-bank-plan.md](docs/question-bank-plan.md)). Access in `src/server/bank-access.ts`; the three built-in categories keep `exam` so plan prices still come from `canOpenExam`. Old `/question-bank/[exam]/…` URLs redirect |
| **Profile page (name + phone)** | **built; migration applied to Neon 2026-10-13** | [docs/profile-and-group-chat-plan.md](docs/profile-and-group-chat-plan.md) §1. Sign-in no longer overwrites a name the user saved (`profileUpdatedAt`) |
| **Group chat (3–20 friends)** | **built; migration applied 2026-10-13; integration tests + three-browser check not run** | same doc §2. Separate tables (`ChatGroup`, `ChatGroupMember`, `GroupMessage`); 1:1 chat untouched |

### Collaboration progress (update as each step lands)

- [x] M0 — this file + plan answers recorded
- [x] M1 — schema + migration `20261014000000_collaboration` (applied to Neon 2026-10-14)
- [x] M2 — friends (`src/server/actions/friends.ts`; on Messages: “Friend” dialog to add, the chat’s ⋮ menu to remove, Requests chip; friends show in the chat list, no separate friend list)
- [x] M3 — notifications + live updates (`/api/live`, bell, dashboard requests card, `LiveProvider`)
- [x] M4 — sharing: note, task, Preliminary set, Short Question set (`shares.ts`, `share-copy.ts`, `ShareButton`)
- [x] M5 — messages + socket.io server (`messages.ts`, `chat-panel.tsx`, `realtime/`)
- [ ] M6 — **run `pnpm test:integration`** (needs `.env.test`), **two-browser manual check**, deploy the
  socket server (owner's VPS, later)

What is verified so far: unit tests (13), `tsc`, `eslint`, `next build`, and the socket server
(token auth, `/emit` auth, per-user rooms) run locally. The integration suite
(`src/server/collaboration/collaboration.itest.ts`: friends, all four share types incl. double
accept, rejection, authorization, chat order/unread/paging, unfriend → read-only) is written but has
**not run yet** — it needs a Neon branch URL in `.env.test`.

Key rules (details in the plan): friends only for sharing and chat — except **sharing to a whole
group** (owner, 2026-10-20): every other member gets their own request, `ShareRequest.groupId`
(migration `20261104000000_share_to_group`, applied 2026-10-20) remembers the group, accepting
needs friendship or both still in that group, a SYSTEM line goes to the group chat, and a
non-friend sender's email stays masked; the recipient previews the
whole shared item (`SharePreviewDialog`) and can accept only from there; a share is a copy frozen at send
time and lands in the recipient's section (subject matched by name or created); accept is
idempotent (conditional status update + `createdItemId` in one transaction); exact-email search
only, strangers see a masked email; unfriending keeps chat history read-only and cancels waiting
shares; Postgres is the source of truth and socket.io only pushes, with polling as the fallback.
Server-only helpers that take a user id live in `src/server/collaboration/*` — **never export them
from a `"use server"` file**, or the browser could call them with someone else's id.

## Server cost and traffic (audited 2026-12-16, owner: "no wasted bandwidth or API calls")

Production has **no realtime server** (`REALTIME_URL` unset), so everything live is polling. Each
request costs a Vercel invocation plus `requireUser` (~3 queries) and keeps Neon awake. Rules:

- **Polling on every page, visible tab only**: `/api/live` (bell, badges) once a minute + on focus
  (`live-provider.tsx`; 5 min with a socket); shared timer 30 s running / 2 min idle + on view
  (`timer-sync.tsx`). Chat panels poll every 3 s only while a chat is open and no socket. Don't add
  more always-on polling; piggyback on these or poll only on the page that needs it.
- **Links**: the sidebar and Home tiles use `IntentLink` (`src/components/intent-link.tsx`):
  prefetch on hover/touch/focus only — every signed-in page is dynamic with a loading boundary, so
  each viewport prefetch was a server request (~25 per page view). Use it for long link lists.
- **Fetch only when shown**: Home's `RequestsPanel` asks the server only when the live counts say
  something waits; `JobsReminder` mounts only for the JOB track; dialogs use `enabled: open`.
- **No heavy sums per page**: `getAiQuota` skips the all-time token SUM unless `withUsage`
  (usage page only); the shell and `checkAi` don't need it.
- **Auth**: `upsertUserFromToken` reads first and writes only when email/photo changed (it wrote on
  every token check). Device `lastSeenAt` is touched at most every `TOUCH_EVERY_MS`.
- **Notes autosave**: 1.5 s after typing stops (flush on leaving the note or when the page is
  hidden); the notes list refetches only when the title changed or on leaving the note.
- **Payload size — send what the screen shows; long texts that open on a tap come on the tap**
  (audited 2026-12-16, measured on the DB):
  - Vocabulary lists carry only `hasExplanation` / `hasSentences` (worked out in SQL, so the text
    stays in the DB); one word's text comes from `getVocabExtras` when opened or when a flashcard
    turns. Before: every word's sentences, **~3 MB per visit** (2,048 words), again after each tick.
    Ticks and exams now refresh only `getVocabState` (react-query `["vocab-state"]`), not the page.
  - Question Bank set and chapter pages: readers get only whether a solution/explanation exists
    (`lazy: true`) and fetch one question's notes on opening (`getBankQuestionNotes`, same access
    rules); staff (`question_bank`) still get the text to edit. Largest chapter was ~660 KB.
  - `SolutionNotes` takes `load` + `loadKey` for this; reuse the pattern elsewhere.
  - Left as is (measured small or needed): notes list sends each note's `plainText` (used for the
    preview and in-content search; largest user 64 KB); a user's own Preliminary set in Doing sends
    its solutions (own data, collapsed; AI-solve bar edits them) — make it lazy if sets grow large.
- `router.refresh()` is used only after the user's own actions (checked: no effect calls it, no
  code reloads the page by itself; dev "reload" entries are Fast Refresh after edits).
- Deliberate costs, owner's choice: the outside keep-alive cron hits `/api/health` (`SELECT 1`) every
  ~4 min, so Neon never scales to zero (no ~3 s cold start, but compute runs 24/7); Vercel Speed
  Insights sends one beacon per page view (its own quota, not server time). Deploying the socket
  server (`realtime/`) would cut the polling further.

## Testing and verification

- Before every commit: `pnpm typecheck` and `pnpm lint` (on the changed files at least).
- Unit tests (`pnpm test`, vitest) cover pure logic; they must not touch the database.
- Integration checks run against the Neon **test branch** in `.env.test` only (`pnpm test:integration`).
  Create it in the Neon console: Branches → New branch from `main` → copy its connection string into
  `.env.test` as `DATABASE_URL=…` (git-ignored). The branch starts as a copy, so its schema is current;
  the tests make their own users (`…@example.test`) and delete them afterwards.
- Collaboration by hand: two browsers (one private window) signed in as two accounts — friend
  request → accept, share each type → accept, chat both ways (with and without `pnpm realtime`).
- UI: the owner checks pages in the browser; signed-out `curl` only shows a 307 to `/login`.
  After a schema change, restart dev and watch `.next/dev/logs/next-development.log` for errors.

## Known issues and gotchas

- **Thrown messages from server actions are hidden in production** (React #441; found and fixed
  2026-10-16, checked in a production build): all server throws now use `userError`, all toasts
  `errorMessage`. Anything else thrown shows only the fallback, so internal details never leak.
- `AGENTS.md` is rewritten by `next dev`; keep the `@AGENTS.md` line at the top of this file.
- The Prisma CLI prints an upgrade notice for v8; stay on 6.19 unless deliberately upgrading.
- Vercel runs migrations but **not seeds**; a new database needs `pnpm db:seed-vocabulary` once.
