# Wave 2 (Public) — handoff

**State:** tickets 01–08 done. Ticket 08 (the landing port to concept C) landed in a second
commit after P3-6. Full gate green fresh on 2026-12-11, on the final code:
- `tsc -b` 0
- lint 0 (45 warnings)
- design-gate 0 (`--max 9`, was 11)
- contrast 0
- vitest 160 files / 1449 passed / 25 todo
- build 0

Committed locally, not pushed.

## What changed, by surface
- **Public shell.**
  - Cream ground on every public route, with a sticky cream header (61px).
  - Below `lg` the header is one row: wordmark, Sign in, Menu. The Menu disclosure closes on
    Escape (focus returns to the button), on crossing `lg`, and on choosing a link.
  - The skip link targets `#main`, and `<main>` grows, so the footer sits at the bottom of
    short pages.
  - The footer lockup matches the header. Every target is 44px.
  - `--header-h: 61px` lives in `src/index.css`. The sticky rows on /jobs and job detail
    offset by it.
- **Kit.**
  - `Display` is 900 at −0.03em with a 28px floor, and now uses `cn()`.
  - `Btn` is a bold pill with the press scale, sized 44/54. The `onScene` variant is gone.
  - `buttonClasses()` (`src/components/ui/buttonClasses.ts`) is the app's Link-as-button
    class string; `Button` uses it.
- **/pricing.**
  - Legal-draft strings are verbatim.
  - "+ GST" is on every fee figure, and the agency statistic is gone.
  - The seeker copy is true: employers list free, and the dead toggle instruction is gone.
  - The price figure "$200–800" has "+ GST" on its own line. Measured in Chrome, it never
    overflows the card: scrollWidth/card width is 301/359 at 390, 162/220 at 768, 240/298
    at 1024 and 299/357 at 1440.
- **Legal.**
  - Terms §5 and the two Privacy lines are verbatim from `legal-draft.md`.
  - Titles are in sentence case, and "Last updated" is **11 December 2026**.
- **/jobs.**
  - The submit is "Find work" (pill), and the h1 is 900.
  - The radial glow is gone, and the quick-filter pills are 44px with a white focus ring on
    green.
  - Inputs are 16px below `md` (shared `Input` and `Select`).
  - The empty state promises nothing manual.
  - The sort label is "Best match", and the filter headings are in sentence case.
- **Job detail.**
  - Every action goes through `Button`/`buttonClasses`.
  - Labels are Find work / Sign in / Create a profile / Apply.
  - The h1s are 900.
  - Clipboard feedback is true: success only when the copy resolves.
  - Salary and dates use `en-NZ` and `Pacific/Auckland`.
  - The scrim uses an ink tint.
  - The visitor bar wraps below `sm`.
- **/for-employers.**
  - Cream bands, and the empty half-panel is gone.
  - Numerals now sit outside the icon tiles.
  - Copy now reads "matched as they apply", with no "ranking".
- **404.**
  - "Find work" and "Go home" via `Btn`.
  - The h1 is 900 at −0.03em.
- **P2-1 sweep.** NZ positioning is removed from the site meta, `usePageMeta` default, /jobs
  meta, footer, 404 meta, Terms meta, Home copy and `public/llms.txt`. `llms.txt` also still
  described per-listing pricing; that is fixed. Kept as facts: regions, NZD, NZBN, governing
  law, Privacy Act, `addressCountry`.

## Verified by the orchestrating session
- Each ticket's `done_when` was re-run, and the full gate was run fresh twice (after 07 and
  after the review fixes).
- Ratchets were watched red:
  - display-face-floor off-weight pin 28 → 26 (red at 25)
  - a planted hex makes design-gate exit 2
  - a planted `--color-text-muted: #b0b0b0` makes contrast exit 1
  - the clean versions exit 0
- **QA** (`/gstack-qa-only`, degraded: one scripted Chrome run, `.gstack/tmp/wave2-qa.mjs`)
  covered seven routes at 390/768/1024/1440, with normal and reduced motion. Shots and
  `check-log.json` are in `audit/shots/wave-2/after/`. Results:
  - 0 console errors, except the 404 route's own document 404 (W2-not-found-02 confirmed
    correct).
  - No horizontal overflow, and a cream ground everywhere.
  - No NZ text except the legal facts.
  - Footer at the document bottom.
  - At 390, Tab order is skip link → wordmark → Sign in → Menu → search (16px) → region →
    Find work → pills (white ring). Every ring paints.
  - Escape returns focus to Menu.
  - The /jobs sticky row sits flush under the header (61/61).
- **Code review** (two-axis, report-only subagent) found no blockers. Fixed:
  - the `onScene` alias
  - `Display` `cn()`
  - "Submitting…" / "Confirm application"
  - "ranking" copy
  - apply textarea `md:text-[15px]` (spec)
  - a pointer from ShellNav to `--header-h`

- **/break-ui** on /jobs, job detail and /pricing (after the commit, on the final build,
  `.gstack/tmp/wave2-breakui.mjs`). Supabase REST was intercepted with three worst-case
  jobs: a 100-char title, a long farm name with emoji and macron, non-Latin text, a
  9,999,999 salary and a null salary. At 390 and 1440:
  - No overflow and 0 console errors on /jobs or job detail.
  - The job-detail h1 is 900; the long title truncates in the breadcrumb.
  - The visitor bar is 109px tall at 390, against 144px of page padding, so nothing is
    covered.
- **Sticky offsets, measured** (`.gstack/tmp/wave2-sticky*.mjs`, 20 fixture jobs, 1440×900,
  `getBoundingClientRect` mid-scroll):
  - Nav 0→61.
  - Job-detail breadcrumb bar at 61.
  - Job-detail sidebar pins at 121 (scrolled 150 and 300) and releases at the end of its
    column.
  - /jobs filter rail pins at 77.
  - /pricing overflows its tier cards at 1440 only when a synthetic 63-character word is
    injected. The copy is static, so this is noted, not fixed.
- **QA re-run on the final build**, into `audit/shots/wave-2/after/`. It overwrote the
  pre-review shots, and the results are the same as the first run.
- **Home looked at (home_390, home_1440).** The production Home's look **has changed in this
  wave** through the shared kit: Display at 900 −0.03em, the `Btn` pill skin with its
  white secondary, cream ground, and the P2-1 copy (no NZ, "Workers never pay"). This was then
  replaced outright by the concept C port (ticket 08, below). Either way the production
  homepage changes on the next deploy.

## Not verified
- **Live job detail and a non-empty board on real data.** Prod has 0 active jobs. They were
  seen only with intercepted worst-case data (above) and fixture render tests.
- **W2-job-detail-04 (draft authorisation).** Per migrations
  `031_rls_initplan_performance.sql:124-148` and `059:32`, `jobs` SELECT is:
  - the owning employer (FOR ALL)
  - authenticated users with `status='active'`
  - anon with `active`

  So a non-owner employer cannot read a draft. The **live `pg_policies` was not read**: the
  project-scoped Supabase MCP returned "Unauthorized" (no access token). Run
  `select policyname, cmd, roles, qual from pg_policies where tablename='jobs'` to close it.
- Signed-in shell, checked in vitest only: role links, avatar menu, Sign Out and the phone
  panel's role links.
- E2E selector edits (`prod-smoke.spec.ts`, `seeker-browse-jobs.spec.ts`) were not run, so as
  not to trigger the Playwright setup project.

## Decisions taken in-wave (no ruling needed, recorded)
- Header breakpoint `lg`; header z-40; signed-in phone panel holds role links only.
- "+ GST" on its own line under the figure; price clamp minimum 1.75rem (28px floor).
- Pricing tier line "Scored applicants, ordered by fit" → "Applicants matched to the job".
  This is concept C's phrase and the "matched, never sorted" rule; it is not in
  `legal-draft.md`.
- ForEmployers close "See pricing" is now a `Btn` outline. The text link measured 4.47:1 on
  brand-50.
- SignUp's legal link text is in sentence case, to match the page titles.
- "Applied" on job detail is now the disabled primary (green at 50%); it was a grey slab.

## Ticket 08: landing port (done, second commit)
Unblocked by P3-6. Harry: "We have the licenses for the photos so just keep going".
- **Home is now concept C** (`src/components/landing/HomeC.tsx`; `Home.tsx` wraps it in
  `PublicShell`). Sections:
  - hero with two doors: straw "work" door holding the search, brand-900 "staff" door
  - board of real listings
  - two-lane steps
  - sectors
  - Good to know
  - the two-halves close
- **Removed:** `V12Sections.tsx` and `V12Roles.tsx` (their query and four states moved into
  the board), and four icons that only they used.
- **Photos:** `public/photos/doors/*.webp` (25KB work, 28/80KB hire) with `PROVENANCE`.
  `PROVENANCE` is served publicly with the site, so it holds only the licence line and each
  file's source. Internal notes:
  - The originals are in `docs/design/design-reference/Farm photos/` (gitignored). The work
    frame is byte-identical to `design-lab/public/photos/calves.jpg`; the hire frames come
    via `muster-wide-960/1900.jpg`.
  - The work frame is 612px, stock-comp size (`design-lab/REPORT.md` §12). It may be a
    preview rather than the licensed download, and it upscales about 2x on retina.
  - Owed by whoever holds the licences: the photographer, source URL and licence reference
    for each frame.
- **⚠ Before any push: licence type per frame.** "Licensed" does not settle whether a frame
  may sit in a **public** repo. `research/door-photography.md` §1/§4 allows only Unsplash,
  CC0 or owned frames in git. Paid stock (iStock, Adobe) bars third-party download of the
  stand-alone file and must be gitignored and fetched at build. Harry should confirm the
  licence type for each frame. If either is paid stock, its file leaves git before the first
  push, because after a push the history is permanent.
- **Invented content dropped (P3-6 §2):**
  - concept C's example board and its "Example" rows
  - the general-job-site comparison advert
  - the whole Match section (its farm and person are invented)
  - the old Home's preview board ("Strong match") and split cards ("12 applicants",
    "3 shortlisted, 2 interviewing")
- **Board states:** with no active jobs it shows "No roles listed right now", plus Create a
  profile and Post a job.
- **Copy changes from concept C:**
  - board heading is "Jobs on the board"
  - the cost answer ends "…the bands are on the Pricing page" (so the only action labels stay
    the allowed three)
  - hire-door ticks are brand-lite, not straw (straw stays on the seeker side)
- **Sector links:** Dairy, Sheep & beef and Arable filter by `sector`. Horticulture,
  Viticulture and Forestry have no DB sector value, so they go as `?q=<sector>`, a title match
  that will usually return nothing. A keyword typed in the door search wins over an
  unfilterable sector.
- **Verified:**
  - full gate 0 on the final code
  - QA at 390/768/1024/1440, normal and reduced motion: 0 errors, no overflow, h1 900 at
    36→72px, no NZ text
  - every Home action is ≥44px; the close-panel links were 36px and are padded to 44
  - focus rings read off `document.activeElement` (by the implementer): ink on straw, white
    on green
  - the loaded board with worst-case data (`breakui-home-board_*.png`) has no overflow
- **Motion:** the hero rise only (`.motion-rise`, 0/50/90/120/180ms).
- **Not verified:** real phones/Safari; LCP not re-measured (the work photo is a 612px frame,
  ~25KB).

## Carried forward
- **GST downstream (Wave 5, important):** `JobStep7Confirm.tsx:99`, `HireConfirmModal.tsx:95`
  and `domain.ts:545-547` still quote fees without "+ GST", on the screens where the employer
  accepts the fee.
- **R1 not closed (Waves 3/5):** `PhoneVerification.tsx:140,168` and
  `NzbnVerification.tsx:140,173` pass `text-[13px]` to `Input`. tailwind-merge keeps it below
  `md`, so those fields still zoom on iOS. Drop the overrides.
- **Two pill builders (Phase D):** `V12Kit.Btn` (54px lg, 200ms) and `buttonClasses` (48px lg,
  150ms) differ. Build `Btn` on `buttonClasses` when the landing port lands.
- **"Apply Now" / "Submitting..."** survive in `ExpandableCardTabs.tsx:201` (Wave 4) and
  NzbnVerification (Wave 5).
- **Logo (W2-chrome-02):** unruled.
- **The skip-link target's focus ring is invisible:** the `<main>` outline falls under the
  header and footer. `index.css`, Phase 4.
- **Header and footer edges** differ by about 23px at 1440 (nav vs footer container padding).
- **`V12Roles.tsx:101`** empty-state headline is still 500. The Home port replaces it.
- **Pre-existing:**
  - an admin session gets the seeker link set in ShellNav
  - the avatar menu has no Escape handler
  - `tests/signup-role-preselect.test.tsx:289` has a vacuous `/\bNZ\b/` (textContent joins
    words)
- **"Last updated: 11 December 2026"** must equal the day Harry pushes the legal text.
- **/jobs filter rail is taller than the viewport:** 1697px against a 900px viewport, with no
  max-height or scroll. While it is pinned, the lower filters (herd size and below) can only
  be reached once the results list ends. Existing behaviour (it was `sticky top-4` before
  this wave); give it `max-h-[calc(100dvh-var(--header-h)-2rem)] overflow-y-auto` in Wave 4.
- **Similar jobs salary formatter** shows 9,999,999 as "$10000k – $10000k". Existing
  `k` formatter, extreme value; round to "$10M" or plain figures when Wave 4 touches it.
- **Job detail section headings** are in Title Case: "Compensation & Benefits", "Farm
  Details", "Similar Jobs". Sentence-case them in Wave 4.
- **Public repo, private data (pre-existing, flagged by the implementer):**
  `.planning/design-uplift/DECISIONS.md` P3-5 publishes the prod seeker test account's user id
  and login email. Redact before the next push.
- **Home copy is static and assumes an empty board.** "The board is new and still filling"
  (work door) and "Why is the board quiet?" (Good to know) become false once listings exist.
  Make them conditional on the board's count, or reword, before the first real listings.
- **The work-door photo shows a recognisable face.** `research/door-photography.md` §2 and
  `docs/PRODUCT.md:34` say figures face away. Replace it when the photography spec is
  revisited.
- **Home at 768/1024:** the work-photo band crops the worker at the shoulders at 768, and the
  door search placeholder truncates at 1024 ("tractor d…"). Cosmetic.
- **Unsearchable sectors:** add horticulture/viticulture/forestry to the `jobs.sector` domain
  (Wave 4/5) so the Home sector links filter instead of title-matching.
- `.claude/launch.json` is still untracked; a hook refused a write to it.

## Motion in this diff (operator: run `/emil-design-skills:review-animations`)
- `Btn` press `scale(0.97)`, transition `color,background-color,border-color,scale` at 200ms.
- The one authored moment: Home hero rise (`.motion-rise`, 480ms, staggered 0/50/90/120/180ms; reduced motion is a 200ms fade).

## Operator to type
`/emil-design-skills:learn-taste` and `/emil-design-skills:review-animations` (both are
user-only).
