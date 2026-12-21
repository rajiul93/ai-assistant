# Study tracks: Job + University Admission

Status, decisions and next steps for turning Prep from a job-exam app into one that also serves
university-admission candidates. Read this before touching onboarding, plans/pricing, menus or the
admission pages. Started 2026-12-16 on `dev`.

## Owner's decisions (2026-12-16)

- **Two tracks**: `JOB` (everything Prep did so far) and `ADMISSION` (new). A user can hold one or
  both; holding both shows both menu groups.
- **Trial**: every track starts with **7 days free, full access** (AI included, no per-day limits).
  After the trial, only a limited free part stays open — **what stays free is not decided yet**
  (owner will say). Then a subscription is needed for everything.
- **Plans per track**: 1 week free trial → **1 month / 3 months / 6 months**. Everything is
  included in a plan (AI and all features); nothing is priced or limited separately (no AI tiers,
  no per-exam prices, no per-day AI limits). Prices are set by the super admin, as today.
- **Onboarding**: after Google sign-in, a screen asks "admission or job?", then shows that track's
  plans **right there as four cards** — 7 days free (everything), 1 month, 3 months, 6 months
  (owner, 2026-12-16: not a jump to the Plans page) — and the same cards are on the Plans page.
  Once a track is picked, later sign-ins go straight to the app.
- **Adding the second track**: done by the user on the **Billing/Plans page** ("you're on Job, add
  Admission" and the reverse). The track never changes by itself.
- **Roles**: super admin and staff stay as they are. "Customer roles" = the tracks a customer holds
  (Admission customer / Job customer), to be shown and managed from the staff side
  (`/admin/customers` or its own menu) — not built yet.
- **Menus** (sidebar and the phone "More" sheet):
  - **টুলস** (everyone): Tasks, Notes, Subjects (the user's own tree), Study Plan, Progress,
    Preliminary, Short Question, Vocabulary, Typing, ভিডিও.
  - **চাকরির পড়াশোনা** (JOB): জেনারেল (`/question-bank/general`), বিগত সালের প্রশ্ন
    (`/question-bank/previous`), Jobs, Confusion. The bank's two halves (its tabs) are menu items
    since 2026-12-16 (owner); `/question-bank` itself stays as the page linking both (breadcrumbs).
  - **অ্যাডমিশন** (ADMISSION): বিষয়ভিত্তিক পড়া (GK, Bangla, English), বিগত সালের প্রশ্ন, মডেল টেস্ট,
    অ্যাডমিশন (`/admission/applications`: where the user applied for admission, with notes — the
    admission track's Jobs page; empty for now), Confusion.
  - **Order** (owner, 2026-12-16): track groups first (চাকরির পড়াশোনা, then অ্যাডমিশন), then টুলস,
    then আরো — in the sidebar, the phone More sheet and on Home.
  - Confusion is in **both** track groups (owner, 2026-12-16, moved out of টুলস). Since 2026-12-21
    (owner) it is one page filtered by track: `/confusions?track=job|admission`, `Confusion.track`
    (migration `20261221000000_confusion_track`; old entries are JOB, or ADMISSION for
    admission-only users). A user with both tracks can switch on the page and move an entry in its
    edit dialog; a user with one track sees all their entries. `/confusions` alone redirects.
  - **আরো**: Messages. **অ্যাকাউন্ট**: Plans, AI ব্যবহার, রেফার করে আয়, সেটিংস (+ Profile).
- **Admission বিষয়ভিত্তিক পড়া = the job track's, shared** (owner, 2026-12-17: "the two studies
  are ~90% the same"): `/admission/subjects` → `/[subjectId]` → `/[chapterId]` shows the very same
  `BankSubject` → `BankChapter` → article / MCQ / short question rows as `/question-bank/general`,
  with no track column and no copy — a subject or lesson added or edited on either page shows on
  both. Same components (`SubjectGrid` / `ChapterGrid` take a `base` path), same actions and access
  rules; only the breadcrumb differs (অ্যাডমিশন › বিষয়ভিত্তিক পড়া). `revalidateBank` refreshes both.
- **Admission content (later, not now)**: past admission
  questions work like the BCS past-year sets (category → year → set, sent to Preliminary); model
  tests are Preliminary-style timed exams. For now these three are empty "শীঘ্রই আসছে" pages.
- The project is **not live yet**: no old customers or old plans need to be kept working.

Assumed by Claude, not yet confirmed by the owner (change here if the owner says otherwise):
- The trial is **per track** (adding Job later after an Admission trial gives Job its own week).
- Choosing "buy a plan" on the welcome screen **also starts the trial**, so the user isn't locked
  out while a bKash/Nagad payment waits for approval.
- Bought days start **after** the same track's running trial and paid days (nothing is lost by
  buying early).
- No discount for holding both tracks (asked; no answer). Starting prices in the migration are
  placeholders: 299 / 799 / 1499 taka for each track — the super admin must set real ones.

## Done (phase 1: login flow + menus) — 2026-12-16, on `dev`

- **Schema**: `enum StudyTrack { JOB ADMISSION }`, `model UserTrack` (userId, track,
  `trialEndsAt`, createdAt; `@@unique([userId, track])` = one trial per track, ever). No column on
  `User`: "onboarded" = has any `UserTrack` row. Migration
  `prisma/migrations/20261216000000_user_tracks/migration.sql` (additive, idempotent).
  **Applied to Neon 2026-12-16** (direct host). Existing customers have no rows, so their next
  visit goes to /welcome.
- `src/lib/tracks.ts` (pure): `Track`, `TRACKS`, `TRIAL_DAYS = 7`, `TRACK_INFO` labels, `trialEnd`.
- `src/server/tracks.ts` (server-only, takes a user id — never export from a `"use server"` file):
  `trackRows` (cached per request), `tracksOf(user, admin?)` (staff → both), `trackAccess(userId)`
  (per track: chosen, trial, `paidUntil`, `active`, `openUntil`, `endedAt`; an entitlement without
  a track counts as JOB), `anyTrackActive`.
- `src/server/actions/tracks.ts` `chooseTrack(track)`: adds the track with a 7-day trial;
  `createMany … skipDuplicates`, so repeating it never restarts a trial.
- **Flow**: login → `/dashboard` → `(app)/layout.tsx` sends a customer with no track to
  **`/welcome`** (`src/app/welcome/page.tsx`, outside the `(app)` group; staff and users with a
  track are sent back to `/dashboard`). `src/components/onboarding/welcome-flow.tsx`: step 1 pick
  a track (two cards), step 2 the track's four plan cards (`PlanShop`, see phase 2): the free card
  calls `chooseTrack` and opens the dashboard; a paid card calls `chooseTrack` first (`beforePay`,
  so an SSLCommerz return lands inside the app) and pays in place. Sign-out button in the header.
- **Menus**: `src/components/nav-links.ts` — new admission links, `TRACK_OF` (which page belongs to
  which track), `linksFor(tracks)`, new `NAV_GROUPS` (above). `AppShell` takes `tracks` and passes
  only visible links to the sidebar and the More sheet. Sidebar "মূল" is now only Home. On phones
  "রেফার করে আয়" moved from an "আরো" tile to the profile card's account buttons (2×2 grid).
- Admission pages: `src/app/(app)/admission/{past-questions,model-tests,applications}/page.tsx` using
  `src/components/admission/coming-soon.tsx`; `admission/subjects` is the shared bank (above).
- **Home** (`src/components/dashboard/dashboard-view.tsx`, `tracks` from `tracksOf` in the
  dashboard page): the banner's goal line follows the tracks (চাকরি: "লক্ষ্য সরকারি চাকরি",
  অ্যাডমিশন: "লক্ষ্য পছন্দের ভার্সিটি", both: "লক্ষ্য ভার্সিটি ও চাকরি"); the shortcut tiles come in
  groups — each track's own tiles (`TRACK_TILES`) first, then "টুলস" (`toolTiles`).
- Tagline in the shell logo and on /login: "চাকরি ও অ্যাডমিশনের প্রস্তুতি, এখন আরও সহজ".

## Done (phase 2: track plans + Plans page) — 2026-12-16, on `dev`, not committed

- **Schema** (migration `prisma/migrations/20261216010000_track_plans/migration.sql`, additive,
  idempotent, seeds 6 plans): `model TrackPlan` (track, days, label, priceBdt, active, sortOrder;
  unique track+days); `Payment.track`, `Payment.planType` now nullable (old tier plans only);
  `Entitlement.track`. **Applied to Neon 2026-12-16** (direct host), with the placeholder prices.
- **Access = any open track** (trial or paid, "everything included"):
  - `hasPremium` (`src/server/premium.ts`) → `anyTrackActive`.
  - `examAccess` (`src/server/pricing.ts`) → all job exams while JOB is open; none otherwise.
  - `getAiQuota` / `checkAi` (`src/server/ai-access.ts`): open track → `limit: null`,
    `planEndsAt` = latest `openUntil`; none → `noplan` / `expired`. **No per-day limits and no
    token cap any more**: `checkAi(user)` takes no kind/ref (all call sites changed), `AiLock` lost
    `"daily"`, `aiToday` and `AiUse` writes are gone.
  - `getPlanStatus` (`src/server/billing.ts`) is a one-line summary over `trackAccess` (profile,
    usage page); tokens are gone from it.
- **Buying**: `src/lib/pricing.ts` (pure: `PlanOffer`, `perMonth`, `savingPct`, `planName`; tests
  in `pricing.test.ts`). `src/server/pricing.ts`: `loadPlans`, `planForPurchase`, `loadSettings`
  (only `gatewayEnabled` still used). `src/server/actions/billing.ts`: `getBillingOverview` →
  `{ plans, tracks (TrackState per track), accounts, gateway, phone, payments, credit }`; the client
  sends `{ planId, source: page | chat | welcome }`; `paymentData` copies track, label, days, price
  (`breakdown` keeps them too, `tokens: 0`). bKash/Nagad, SSLCommerz and affiliate credit work as before.
- **Approval** (`approvePayment`, `src/server/billing.ts`): entitlement with the payment's track;
  starts at the latest of now, that track's trial end, and that track's paid end; adds a missing
  `UserTrack` row (no trial). `cancelSubscription` ends paid periods only (a trial stays).
- **UI**: `src/components/billing/plan-shop.tsx` `PlanShop({ overview, track, source, onTrial?,
  beforePay?, onSubmitted? })` — four cards (free week with its state: start / running until /
  used; 1 / 3 / 6 months with per-month price and "% কম"; the biggest saving is "সেরা দাম"),
  2 per row on phones, 4 on desktop, then `Checkout`. `billing-view.tsx`: "আমার প্ল্যান" banner
  with each track's status, a tab per track, a not-yet-added track can start its trial there
  (`chooseTrack`), payment history. `/billing?track=JOB|ADMISSION` opens that tab.
  `chat-purchase.tsx`: same cards with a track switch.
- **Feature list inside the price cards** (owner, 2026-12-16: "সব ফিচার খোলা" said nothing, and a
  long list under the cards was too much on a phone): each card has "সব NNটা ফিচার দেখো", which
  opens all four cards at once (the row stays even) to the features in 7 numbered steps — names
  only; the ⓘ next to a feature shows its one-line description inside the card. AI features carry
  an "AI" badge, the empty admission pages "শীঘ্রই". Data in `src/lib/plan-features.ts`, audited
  against the code that day — **update it when a feature is added, removed or gated differently**.
- **AI needs a daily limit after all** (owner, 2026-12-16, later the same day): "অবশ্যই এআই এর
  দৈনিক সীমা থাকবে". The copy no longer promises "no limit" anywhere (plan cards, the feature
  list, the usage page) — it says "পেইড AI" for the user's needed work. **The code still has no
  limit** (removed in phase 2 above); the daily limit's size and how it is counted are waiting for
  the owner.
- **Super admin prices**: Admin → Billing → Pricing (`src/components/admin/pricing-panel.tsx`,
  actions `getPricingAdmin`, `saveTrackPlan`, `saveGateway` in `src/server/actions/pricing.ts`):
  per track the three plans (name, price, on/off) and the SSLCommerz switch. Lengths are fixed
  rows; plans are turned off, never deleted.
- Customer AI usage page (`CustomerUsageView`): "পেইড AI চালু · until" or the no-plan
  card, plus request counts. Landing page prices: a row per track, a column per plan length.
- **Unused now, still in the DB** (drop later with a migration, ask first): `AiTier`, `ExamTrack`,
  `PlanDuration`, `AiUse`, `PricingSettings.systemPriceBdt/allTracksDiscountPct`, `PlanPackage`,
  `Payment.trackIds/allTracks/tokens`, `Entitlement.tokens/trackIds/allTracks`.
  `docs/subscription-plan.md` describes the old tier pricing — superseded by this doc.

Verified: `pnpm typecheck`, `pnpm lint`, `pnpm test` (177). Not tried in a browser yet.

## Traffic audit (2026-12-16)

The owner asked for a whole-project check of wasted requests; findings and fixes are recorded in
CLAUDE.md → "Server cost and traffic" (requests and payload sizes). Touching this feature: `JobsReminder` mounts only for the
JOB track; Home's tiles and the sidebar prefetch on intent (`IntentLink`).

## Known gaps

- Track pages are **hidden from menus only**: an admission-only user can still open `/jobs` or
  `/question-bank` by URL. Decide with the owner whether to block them (a check in those pages).
- The page search (`PageFinder`) and dock shortcuts (`src/lib/quick-items.ts`) still list every
  page, including the other track's.
- Landing page (`src/components/landing/landing-page.tsx`): prices and the plans text are updated;
  the rest of the page still speaks only of job exams.
- The admin billing list and customers page show the payment's `packageName` ("অ্যাডমিশন · ৩ মাস")
  but don't filter by track yet (phase 4).
- Free trial with unlimited AI can be abused by making new Google accounts; the owner chose "all
  included" — revisit if OpenAI costs jump.

## Next phases

2. ~~Pricing + Billing page~~ — done (above).
3. **After-trial free part**: what stays open without a plan — waiting for the owner's list.
4. **Customer roles for staff**: track + trial/paid per customer on `/admin/customers` (or its own
   menu), with manual add/remove of a track.
5. **Admission content**: ~~subject pages~~ (done 2026-12-17: the shared General bank), past admission questions as
   bank categories (by university/unit), model tests (Preliminary-style), and the admission
   applications page (what it holds: owner will say).
