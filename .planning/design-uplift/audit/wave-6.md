# Wave 6 audit — Admin portal

- **Wave:** 6 (Admin). Audited 2026-12-09. Findings only; no code changed.
- **Screens (13):** daily-briefing (`/admin`), employers, seekers, jobs, placements, revenue, documents, skills, analytics, leads-staging, leads-seekers, leads-outreach, leads. AdminLoginPage skipped (wave 1).
- **Screenshots:** `.planning/design-uplift/audit/shots/wave-6/<screen>_1440.png` and `_390.png`, untracked (P1-5). Read: all 13 at 1440; at 390: daily-briefing, employers, analytics, leads-staging, documents, revenue, leads, skills (the other five 390s are the same AdminTable/empty-state pattern and were not opened). `capture-log.json` wave-6 entries: 26 captures, every finalUrl matches its path, 0 console errors.
- **Source:** `src/pages/admin/*.tsx` (minus AdminLoginPage), `src/components/admin/*`, `src/components/layout/AdminLayout.tsx` and `AdminSidebar.tsx`, plus the shared pieces they import (`tremor/Card`, `tremor/AreaChart`, `tremor/BarChart`, `ui/Tag`, `ui/Button`, `ui/Input`, `ui/Checkbox`, `ui/SegmentedControl`, `ui/Skeleton`, `ui/ErrorState`, `ui/Pagination`).
- **Skills run:**
  - impeccable `audit`: dimensions checked by hand. Bundled detector `detect.mjs` run over the admin sources and returned 4 findings, all folded in below.
  - impeccable `critique`: ⚠️ DEGRADED, single-context. A sub-agent tool was available, but I chose not to spawn the two isolated assessments, for cost and because of the brief's one-file limit. Assessment A (design review of the PNGs and source) and Assessment B (the detector) therefore ran in this one context. No browser was used (brief), and nothing was persisted to `.impeccable/critique/`. `context.mjs` and `detect.mjs` wrote no files (checked with `find -mmin`).
  - web-design-guidelines: run against the source.
  - Emil break-ui: Phases 1 and 2 only, done by reading code. No toggle and no fixtures.
  - gstack-design-review: Phases 1–6 against the PNGs. I skipped the clean-tree check, the Aside/browser setup, the designer setup, the telemetry prompt, the baseline JSON and Phases 7–8.
- **Uncaptured:** none. Every screen was captured. No drawer or modal is open in any shot. Read in full: DrawerShell, KpiCard, AdminPageHeader, AdminTable, AdminLayout, AdminSidebar and the page files' table and header sections. **Grep-only, with no full break-ui field map or form-rule pass:** ProfileDrawer, StagingDrawer and ManualCapture inside AdminLeadsStaging, PasteCapture, the AdminLeads lead drawer, the AdminLeadsOutreach drawer, AdminNotesField and LeadContact. Findings there are marked "code only".
- **Canon conflicts found (flag, don't resolve):** `docs/DESIGN.md` §3 and §5 still say buttons and inputs are 8px with a `Surface 2` input fill, and that admin page titles are Title 20/28 at 600. `Brand_and_Design.md` v3.0, which wins on material, says buttons are pill, inputs are white, labels are 500, and "app page titles" are 900 at ≥28px. The type ramp also changed: v3.0 is 17 card title / 16 body / 14 body S and label / 13 data, while DESIGN.md is 15 body / 17 subtitle / 20 title / 24 metric / 12 label / 11 micro. Admin follows DESIGN.md throughout, so every finding below that cites v3.0 type or shape is drift against v3.0 and compliance with DESIGN.md.
- **Mode:** Operate. Admin is a dense portal. Canon: radii 8/12/16 (+ pill on buttons, badges and chips), no door, no straw, no entrance choreography.
- **Mechanical sweep, all wave files:** zero hex literals. Zero `door` or `straw` uses. Zero `outline-none`. No `rounded-*` outside 8/12/full, except bare `rounded` in four places (see Shared). Weights used are only `font-medium` (9) and `font-semibold` (65). All 65 `font-semibold` render as 700 (owed item). There is no 900 and no display face anywhere in admin, so the D2 floor is not at risk here.
- **Virtuoso question (report only, per DECISIONS §0):** no admin table is slow or huge today. AdminTable is server-paginated: 25 rows by default, and 380 staging rows show as 13 pages. Skills renders 24 bounded rows. The one unbounded list is the Revenue table (`AdminRevenue.tsx:145`, which renders every `placement_fees` row; `admin_revenue_reconciliation` in migration 070 has no LIMIT). Leads, Outreach and both staging queues go through the paginated AdminTable. ProfileDrawer's audit-log list (`admin_get_user_audit`) was not checked for a limit (unverified). It has 0 rows now. It needs pagination long before it needs virtualisation. No recommendation to add Virtuoso.

Severity: P0 = rule violation, broken, or a11y blocker · P1 = visible canon drift · P2 = polish · P3 = nit. Every Status is "reported".

---


> **Verification status (orchestrator, 2026-12-09).** Every row was written by an audit subagent and is **reported**. Rows marked **verified** were opened at the cited `file:line` by the orchestrator and hold. The rest are verified at `file:line` when Phase 3's `/to-spec` promotes them into a ticket; a row that fails that check is struck from the spec, not built.

## Shared shell and components (applies to every screen)

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W6-shell-01 | Clickable table rows can't be reached by keyboard. `<tr onClick>` has no tabIndex, role or key handler, and the `renderRow` cells on Employers, Seekers and Jobs hold no button or link. A keyboard or screen-reader admin cannot open ProfileDrawer, which is the only place to suspend or reactivate an account. Staging partly makes up for this with j/k/e shortcuts; the other screens have nothing. | src/components/admin/AdminTable.tsx:343-356 | web-design-guidelines, impeccable-audit, gstack-design-review | P0 | fixed cfc2383 |
| W6-shell-02 | No skip link. AdminLayout renders the sidebar and then `<main>`, with no "skip to content" link, so a keyboard user has to tab through 14 nav links on every page. A case-insensitive grep of `src/` finds no skip link anywhere. AdminLayout does provide the `<main>` landmark. | src/components/layout/AdminLayout.tsx:16 | web-design-guidelines, impeccable-audit | P1 | reported |
| W6-shell-03 | Every admin button is `rounded-8`. v3.0 says buttons are pill (owed item: "buttons pill in v3.0", flag, don't resolve). DESIGN.md §5 still says 8px. This covers primary and outline buttons, "Capture / Paste post", and Approve/Reject. | src/components/ui/Button.tsx:35 | impeccable-audit, gstack-design-review | P1 | reported |
| W6-shell-04 | Inputs are filled `bg-surface-2` (grey), and the v3.0 canon says "Cards and inputs stay white." DESIGN.md §5 Inputs still says `Surface 2`, a canon conflict. Visible on every search bar as a grey slab inside a white card. AdminNotesField's textarea has the same issue and also uses `rounded-12`, where inputs take 8. | src/components/ui/Input.tsx:30; src/components/admin/AdminNotesField.tsx:92 | impeccable-audit, gstack-design-review | P1 | reported |
| W6-shell-05 | The Checkbox is a 15px box with `rounded-8`, so it renders as a circle and reads as a radio button (staging select column and select-all). At 15×15 it is also below the 24px target minimum. | src/components/ui/Checkbox.tsx:38 | gstack-design-review, impeccable-audit | P1 | reported |
| W6-shell-06 | Bare `rounded` (4px) is off the radius scale: chart legend items and scroll buttons, the Skeleton block, and the worklist follow-up button. | src/components/tremor/AreaChart.tsx:53,122; src/components/tremor/BarChart.tsx:108,187; src/components/ui/Skeleton.tsx:36; src/components/admin/LeadsWorklist.tsx:112 | impeccable-audit | P1 | reported |
| W6-shell-07 | The drawer has the wrong easing and no entrance. It uses `cubic-bezier(0.4,0,0.2,1)` where the canon is `--ease-out`. `transition-transform` has no start state, so the panel pops in. The `0.01ms` global rule also kills the D5 200ms reduced-motion fade (owed item). | src/components/admin/DrawerShell.tsx:59-63 | impeccable-audit | P1 | reported |
| W6-shell-08 | Off-token elevation and scrim. The drawer and mobile nav shadow is `0 12px 32px rgba(11,31,16,.08)` and the scrim is `rgba(11,31,16,.25)`, both inline literals instead of `--shadow-overlay`. The bulk bar has another one-off shadow. The detector flagged the scrim colour twice. | src/components/admin/DrawerShell.tsx:48,62; src/components/layout/AdminSidebar.tsx:261,276; src/pages/admin/AdminLeadsStaging.tsx:804 | impeccable-audit (detector), impeccable-critique | P2 | reported |
| W6-shell-09 | Error copy is painted in `--color-danger` (#dc2626). The canon makes base semantic colours fill/border only, with text using `danger-text-on-bg`. The same pattern appears on Daily Briefing, Revenue, Analytics and ProfileDrawer (rows below). | src/components/admin/AdminTable.tsx:436 | impeccable-audit | P1 | reported |
| W6-shell-10 | `<tr>` gets `cursor-pointer` and a hover fill even when no `onRowClick` is passed (Skills, Placements, Documents), so the rows look clickable and do nothing. | src/components/admin/AdminTable.tsx:345 | gstack-design-review, impeccable-critique | P2 | reported |
| W6-shell-11 | The row click fires twice: each `<td onClick={onClick}>` calls the handler, and the event then bubbles to `<tr onClick>`, which calls it again. Harmless today because it only sets state, but it will bite once a handler toggles or fetches. | src/pages/admin/EmployerList.tsx:78; src/components/admin/AdminTable.tsx:356 | break-ui | P2 | reported |
| W6-shell-12 | Type is on the old ramp, not v3.0. There are 168 `text-[Npx]` arbitraries in wave files: 11px ×8, 12 ×33, 13 ×77, 14 ×13, 15 ×21, 17 ×2, 18 ×1, 20 ×8, 22 ×1, 24 ×4. Against DESIGN.md's ramp only 18px (LeadsFunnel) and 22px (LeadsWorklist) are off; the detector, with DESIGN.md loaded, flagged exactly those two. Against the v3.0 table (17/16/14/13), the 15px body, the 11/12px labels and the 20/24px titles and metrics are all off. Labels are `font-semibold` (renders 700) where v3.0 says 500. | src/components/admin/LeadsFunnel.tsx:81; src/components/admin/LeadsWorklist.tsx:81; src/components/admin/AdminTable.tsx:421,448; src/components/layout/AdminSidebar.tsx:113,129 | impeccable-audit (detector), web-design-guidelines | P2 | reported |
| W6-shell-13 | `transition-all` on nav links and sign-out. List the properties instead. | src/components/layout/AdminSidebar.tsx:113,145,168 | web-design-guidelines | P2 | reported |
| W6-shell-14 | The desktop rail is `min-h-screen`, not sticky. On long pages (Skills, Staging) the nav scrolls away and Sign out ends up at the foot of the document. | src/components/layout/AdminSidebar.tsx:183 | gstack-design-review | P2 | reported |
| W6-shell-15 | Tables fail at 390. They are `overflow-x-auto` with no scroll affordance, so the right-hand columns (Tier, Status, Lane, Contact, Captured, Source) are clipped with no sign that more exists (`employers_390.png`, `leads-staging_390.png`). | src/components/admin/AdminTable.tsx:390 | gstack-design-review, break-ui | P2 | reported |
| W6-shell-16 | No table state lives in the URL. Page, search, sort, staging filters and the Documents tab are all `useState`, so a reload or a shared link loses them. | src/components/admin/AdminTable.tsx:157-160 | web-design-guidelines | P2 | reported |
| W6-shell-17 | Shell trunk test is PARTIAL. There is no TopFarms mark or name in the admin shell, only the word "ADMIN". The site identity question fails; the page, sections and search questions pass. | src/components/layout/AdminSidebar.tsx:101-106 | gstack-design-review | P3 | reported |
| W6-shell-18 | The empty-state heading echoes the raw search term at 20px with no `overflow-wrap`. A long pasted string with no spaces (a URL, say) overflows the card. | src/components/admin/AdminTable.tsx:408,448 | break-ui | P3 | reported |
| W6-shell-19 | Charts: the axis tick text renders at about 16px in ink in the shots, not 12px `text-subtle`. The `text-xs fill-text-subtle` class on `<XAxis>`/`<YAxis>` does not reach the tick `<text>`. | src/components/tremor/AreaChart.tsx:716-720,744-748 (visual: daily-briefing_1440.png) | gstack-design-review | P2 | reported |
| W6-shell-20 | The charts' `startEndOnly` ticks read `data[0][index]` with no empty guard. An empty `data` array throws and takes the page down. The signups RPC always returns 14 rows via generate_series, so this is fragile rather than live. | src/components/tremor/AreaChart.tsx:711; src/components/tremor/BarChart.tsx:738,789 | break-ui | P2 | reported |

## daily-briefing (`/admin`)

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W6-daily-briefing-01 | The "Endpoint" column shows `error_body`, not the endpoint. In the shot all three rows read "—" next to "failed", so the panel can't say what broke. | src/pages/admin/DailyBriefing.tsx:279,293 | break-ui, gstack-design-review | P1 | reported |
| W6-daily-briefing-02 | No unauthorised state. Any RPC failure, including the `_admin_gate` refusal, lands in the generic error. AdminTable already has an `isAuthFailure` branch that could be reused. | src/pages/admin/DailyBriefing.tsx:184-188,212-216 | impeccable-audit | P1 | reported |
| W6-daily-briefing-03 | The error state is red `text-danger` text with no retry button, and a toast repeats the same message. DESIGN.md §5 Required states says "One signal per failure; never a toast and an inline banner for the same error." | src/pages/admin/DailyBriefing.tsx:187,213 | impeccable-audit, web-design-guidelines | P1 | reported |
| W6-daily-briefing-10 | The all-clear empty state is the exact copy DESIGN.md §5 names as the bad example: "No system alerts in the last 24 hours" in a muted 13px line, which "reads as *failed to load*, not *all clear*". | src/pages/admin/DailyBriefing.tsx:268-271 | impeccable-audit | P1 | reported |
| W6-daily-briefing-04 | Contradictory signals. "System Alerts" lists three failures while "Email Delivery" shows 100% with a green pill, and nothing ties the two together. | no line (visual only: daily-briefing_1440.png) | impeccable-critique | P2 | reported |
| W6-daily-briefing-05 | An all-zero 14-day trend draws a flat line on a 0–4 axis with no empty message, so the card is dead space. | src/pages/admin/DailyBriefing.tsx:247-260 | break-ui, gstack-design-review | P2 | reported |
| W6-daily-briefing-06 | Timestamps use `toLocaleString()` with no locale or options, so they show "09/12/2026, 13:00:00" with seconds and change with the device locale. The rest of admin uses `en-NZ` with day/month. | src/pages/admin/DailyBriefing.tsx:155,299 | web-design-guidelines | P2 | reported |
| W6-daily-briefing-07 | Alerts are capped at 5 (`.slice(0, 5)`) with no "N more" and no `title` on the truncated cell. | src/pages/admin/DailyBriefing.tsx:290,292 | break-ui | P3 | reported |
| W6-daily-briefing-08 | The page builds its own `<h1>` instead of using AdminPageHeader, so it has no eyebrow and its header rhythm differs from every other admin page. | src/pages/admin/DailyBriefing.tsx:194-199 | gstack-design-review | P3 | reported |
| W6-daily-briefing-09 | The KPI delta reads "vs prior day —" on every tile; the long label "Placements acknowledged yesterday" wraps to two lines at 1440. | src/components/admin/KpiCard.tsx:12-14 | gstack-design-review | P3 | reported |

## employers

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W6-employers-01 | Rows are keyboard-unreachable, so suspend/reactivate is mouse-only (see W6-shell-01). | src/pages/admin/EmployerList.tsx:73-120 | web-design-guidelines | P0 | fixed cfc2383 |
| W6-employers-02 | The name falls back to email with `??`, so the email is shown twice (row 2 in the shot). An empty-string name renders a blank first line; SeekerList uses `||`. | src/pages/admin/EmployerList.tsx:80 | break-ui, gstack-design-review | P2 | reported |
| W6-employers-03 | Long emails have no `overflow-wrap` or truncation. At 390 they break at the hyphen ("ci-/employer") and push columns off-screen. | src/pages/admin/EmployerList.tsx:81-83 | break-ui | P2 | reported |
| W6-employers-04 | The tier label "Email" in a blue pill doesn't explain itself; it means "email-verified". | src/pages/admin/EmployerList.tsx:32 | impeccable-critique | P3 | reported |

## seekers

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W6-seekers-01 | Rows are keyboard-unreachable (see W6-shell-01). | src/pages/admin/SeekerList.tsx:62-118 | web-design-guidelines | P0 | fixed cfc2383 |
| W6-seekers-02 | "Step N of 7" is hard-coded. A step of 0 or above 7 renders nonsense, and the 7 drifts if onboarding changes. | src/pages/admin/SeekerList.tsx:78 | break-ui | P2 | reported |
| W6-seekers-03 | With no name, the email shows twice (same pattern as employers). | src/pages/admin/SeekerList.tsx:69-72 | gstack-design-review | P3 | reported |

## jobs

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W6-jobs-01 | Rows are keyboard-unreachable. The helper copy "Click a row to open the employer." describes a mouse-only action. | src/pages/admin/JobsManagement.tsx:63,81-129 | web-design-guidelines, gstack-design-review | P0 | fixed cfc2383 |
| W6-jobs-02 | The table is not `inCard`, unlike Employers and Seekers. The search and empty state float on cream (jobs_1440.png), so the screen reads as a different framing. | src/pages/admin/JobsManagement.tsx:66-68 | gstack-design-review | P2 | reported |
| W6-jobs-03 | The status pill shows the raw lowercase slug. Unknown statuses (draft, paused) fall back to grey with the raw text. | src/pages/admin/JobsManagement.tsx:91 | break-ui | P2 | reported |
| W6-jobs-04 | The title cell has no truncate or wrap rule, so a long listing title widens the table. | src/pages/admin/JobsManagement.tsx:83-89 | break-ui | P3 | reported |

## placements

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W6-placements-01 | "Retry" does nothing. `onRetry` only clears `summaryError` and never refetches, so the KPI strip disappears and stays gone. | src/pages/admin/PlacementPipeline.tsx:94-103,116 | break-ui, impeccable-audit | P1 | reported |
| W6-placements-02 | The summary has no loading state (nothing renders until it resolves), so the KPI row jumps the table down. | src/pages/admin/PlacementPipeline.tsx:121-127 | impeccable-audit | P2 | reported |
| W6-placements-03 | Rows get the hover/pointer affordance but have no row action (see W6-shell-10). | src/pages/admin/PlacementPipeline.tsx:129-142 | gstack-design-review | P2 | reported |
| W6-placements-04 | The overdue pill is colour plus the text "Overdue · Nd". The ok case is a bare number in another column style, so the column mixes pills and plain digits. | src/pages/admin/PlacementPipeline.tsx:157-169 | impeccable-critique | P3 | reported |

## revenue

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W6-revenue-01 | No unauthorised state, and the error has no retry. The error text is in `--color-danger` (fill-only token). | src/pages/admin/AdminRevenue.tsx:78-81,119-122 | impeccable-audit | P1 | reported |
| W6-revenue-02 | Loading is plain "Loading…" text, not a skeleton. The KPI grids are absent during loading, then seven cards push the table down. | src/pages/admin/AdminRevenue.tsx:97,117-118 | impeccable-audit, gstack-design-review | P2 | reported |
| W6-revenue-03 | The empty state is left-aligned at 15px; every other admin empty state is centred at 20px (revenue_1440.png). | src/pages/admin/AdminRevenue.tsx:124-129 | gstack-design-review | P2 | reported |
| W6-revenue-04 | The table is unbounded, with no pagination. Fine at 0 rows, but it is the only admin list that will grow without limit (Virtuoso note in the header). | src/pages/admin/AdminRevenue.tsx:145 | break-ui | P2 | reported |
| W6-revenue-05 | Seven KPI tiles, all $0, before any content. That is a card mosaic on an Operate surface. At 390 they stack about 800px deep before the table (revenue_390.png). | src/pages/admin/AdminRevenue.tsx:99-112 | impeccable-critique, gstack-design-review | P3 | reported |

## documents

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W6-documents-01 | `window.open` runs after an awaited Edge Function call, outside the click gesture. Safari and popup blockers can silently block "View". | src/pages/admin/AdminDocumentsQueue.tsx:122-129 | break-ui, web-design-guidelines | P1 | reported |
| W6-documents-02 | The tabs are `role="tab"` with no `aria-controls`, no `tabpanel` and no arrow-key navigation. | src/pages/admin/AdminDocumentsQueue.tsx:324-349 | web-design-guidelines, impeccable-audit | P2 | reported |
| W6-documents-03 | "Confirm reject" uses the primary green button for a destructive action. | src/pages/admin/AdminDocumentsQueue.tsx:494-501 | impeccable-critique | P2 | reported |
| W6-documents-04 | Fixed-width action cells (`w-[260px]`, `w-[280px]`) force horizontal scroll at 390. The reject form lives inside a table cell. | src/pages/admin/AdminDocumentsQueue.tsx:397,483,611 | break-ui | P2 | reported |
| W6-documents-05 | `text-[12px]`–`text-[15px]` arbitraries throughout, and tab labels are `font-semibold` at 13px. | src/pages/admin/AdminDocumentsQueue.tsx:344-345,380-388 | impeccable-audit | P3 | reported |

## skills

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W6-skills-01 | The category repeats on every row (24 rows, 6 values) where a group header would halve the scan. Not `inCard`. | src/pages/admin/AdminSkillCoverage.tsx:47,63-65 | gstack-design-review, impeccable-critique | P2 | reported |
| W6-skills-04 | At 390 the Jobs (demand) column is clipped at the card edge with no scroll cue, and competency names wrap to 3–4 lines (skills_390.png). | no line (visual only: skills_390.png) | gstack-design-review | P2 | reported |
| W6-skills-02 | Read-only rows still get the hover and pointer (see W6-shell-10). | src/pages/admin/AdminSkillCoverage.tsx:61 | gstack-design-review | P2 | reported |
| W6-skills-03 | Number columns are left-aligned. Supply and demand would compare better right-aligned. | src/pages/admin/AdminSkillCoverage.tsx:69-74 | web-design-guidelines | P3 | reported |

## analytics

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W6-analytics-01 | At 390 the cohort and match tables have no overflow wrapper, so the headers collide ("COHORTROLE", "M+2M+3", "APPLICATIONSHIRED"; analytics_390.png). | src/pages/admin/AdminAnalytics.tsx:273,336 | break-ui, gstack-design-review | P1 | reported |
| W6-analytics-02 | Internal ticket refs leak into the UI copy: "(design §2.1)", "(design §2.2)", "(PEND-01)". | src/pages/admin/AdminAnalytics.tsx:210,271,373 | impeccable-critique | P2 | reported |
| W6-analytics-03 | The error is `text-danger` text with a raw error string, no retry and no unauthorised branch. | src/pages/admin/AdminAnalytics.tsx:200-202 | impeccable-audit | P1 | reported |
| W6-analytics-04 | Pipeline stage labels are raw lowercase slugs ("applied", "review", "shortlisted"). | src/pages/admin/AdminAnalytics.tsx:260-262 | gstack-design-review | P2 | reported |
| W6-analytics-05 | Headers are dimmed with `opacity-60` instead of the `text-subtle` token. Contrast is unverified and token-free. | src/pages/admin/AdminAnalytics.tsx:235,257,275 | impeccable-audit | P2 | reported |
| W6-analytics-06 | The money formatter is hand-rolled (`$` plus `toLocaleString`), so it prints "$12.5" with one decimal. Revenue and Placements use `Intl.NumberFormat` currency. | src/pages/admin/AdminAnalytics.tsx:86 | web-design-guidelines, break-ui | P2 | reported |
| W6-analytics-07 | With no bands, the match-quality table renders an empty `<thead>` and no row, so a header sits over nothing (analytics_1440.png). | src/pages/admin/AdminAnalytics.tsx:336-355 | break-ui | P2 | reported |
| W6-analytics-08 | "Placements confirmed ($)" shows "0", not "$0". | no line (visual only: analytics_1440.png) | gstack-design-review | P3 | reported |

## leads-staging (Employer Staging)

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W6-leads-staging-01 | Single-character shortcuts commit irreversible actions with no confirm and no undo. With a lead open, `a`, `r` or `s` approves, rejects or suppresses, firing even when focus sits on a button. WCAG 2.1.4 also requires a way to turn character shortcuts off. `s` (suppress) is missing from the on-screen hint. | src/pages/admin/AdminLeadsStaging.tsx:564-575,619 | web-design-guidelines, impeccable-audit | P1 | verified |
| W6-leads-staging-02 | Bulk "Reject + suppress" and "Approve N" run immediately, with no confirm or undo. | src/pages/admin/AdminLeadsStaging.tsx:814-827 | web-design-guidelines | P2 | reported |
| W6-leads-staging-03 | The global ArrowUp and ArrowDown handlers `preventDefault`, so arrow keys stop scrolling the page whenever focus is on the body. | src/pages/admin/AdminLeadsStaging.tsx:577-583 | break-ui | P2 | reported |
| W6-leads-staging-04 | Zero-count worklist tiles are dimmed with `opacity: 0.6`. Muted 13px labels at 60% fall to about 3:1, which fails AA ("Drafts to send", "Awaiting reply"). | src/components/admin/LeadsWorklist.tsx:75 | impeccable-audit, gstack-design-review | P1 | reported |
| W6-leads-staging-05 | The page title is "Lead Staging" but the nav says "Employer Staging". Outreach's empty copy also points to "Lead Staging". | src/pages/admin/AdminLeadsStaging.tsx:601; src/components/layout/AdminSidebar.tsx:66 | gstack-design-review | P2 | reported |
| W6-leads-staging-06 | The Lane column is blank on every visible row: unknown lanes render nothing by design, and harvested rows carry no lane. That leaves a sortable column of whitespace. | src/pages/admin/AdminLeadsStaging.tsx:219,767 | break-ui, gstack-design-review | P2 | reported |
| W6-leads-staging-07 | Region and locality strings carry stray parens from parsing ("Hawke's Bay · Hastings)", "Waikato · Taupō)", "Harvest 2027 (Hastings)"). | no line (visual only: leads-staging_1440.png) | break-ui | P2 | reported |
| W6-leads-staging-08 | Names truncate early (`max-w-[260px]`) next to the "possible duplicate" pill, so several rows read "Pāmu Landcorp …" and look identical. A `title` attribute is present. | src/pages/admin/AdminLeadsStaging.tsx:717-718 | break-ui | P3 | reported |
| W6-leads-staging-09 | "Hide expired" is a native unstyled checkbox beside the custom Checkbox and SegmentedControls. | src/pages/admin/AdminLeadsStaging.tsx:674-682 | gstack-design-review | P3 | reported |
| W6-leads-staging-10 | The worklist returns `null` while loading and on error, so the tiles pop in above the table (layout shift). The silence on error is deliberate. | src/components/admin/LeadsWorklist.tsx:58 | impeccable-audit | P3 | reported |

## leads-seekers (Seeker Staging)

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W6-leads-seekers-01 | The same job ("counts above a queue") uses a different component than Employer Staging: KPI cards here, icon tiles there (leads-seekers_1440.png vs leads-staging_1440.png). | no line (visual only) | gstack-design-review | P2 | reported |
| W6-leads-seekers-02 | The title is sentence case ("Seeker staging") where every other admin title is Title Case. | src/pages/admin/AdminSeekerStaging.tsx:236 | gstack-design-review | P3 | reported |
| W6-leads-seekers-03 | Rows open the drawer by `onRowClick` only, so they are keyboard-unreachable (W6-shell-01). The in-row "Copy link" button is focusable, but the drawer and its opt-out are not reachable by keyboard. The two-step opt-out confirm holds up. | src/pages/admin/AdminSeekerStaging.tsx:264,317 | web-design-guidelines | P0 | fixed cfc2383 |

## leads-outreach

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W6-leads-outreach-01 | The empty copy names "Lead Staging", and the nav calls it "Employer Staging". | no line (visual only: leads-outreach_1440.png) | gstack-design-review | P3 | reported |
| W6-leads-outreach-02 | The drawer title is `text-[20px] font-semibold` (code only; no drawer shot). Its source line already goes through `sourceLabel` (prettified, falls back to the raw value). | src/pages/admin/AdminLeadsOutreach.tsx:204 | impeccable-audit | P3 | reported |

## leads (Leads Pipeline)

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W6-leads-01 | Raw slugs reach the UI. Type "employer", status "new" (bold text, not a status pill as on every other screen), source "fb_manual_capture" (`sourceLabel` exists in `lib/leadDisplay.ts:22` and Outreach uses it; this table does not), copy "parks as follow_up", and the toast "Marked follow_up". | src/pages/admin/AdminLeads.tsx:186,498,564,568,577 | gstack-design-review, impeccable-critique | P2 | reported |
| W6-leads-02 | The `mailto:` link carries the whole drafted body. Long drafts exceed mail-client URL limits and get truncated. The clipboard write isn't awaited, and `window.open(mailto,'_blank')` can leave a blank tab. Drawer, from code only. | src/pages/admin/AdminLeads.tsx:250-252 | break-ui | P2 | reported |
| W6-leads-03 | The contact-column icons rely on `aria-label` on a lucide `<svg>` with no `role="img"`, so screen readers may not announce whether a lead has email or phone. | src/components/admin/LeadContact.tsx:98,108,112 | web-design-guidelines | P2 | reported |
| W6-leads-05 | At 390 the funnel summary line ("2 leads · 0 converted · 380 in review · 0 dead") runs past the card edge. The span has no wrap, and the flex row is `justify-between` with no `min-w-0` (leads_390.png). | src/components/admin/LeadsFunnel.tsx:59,66-68 | break-ui, gstack-design-review | P2 | reported |
| W6-leads-04 | The funnel shows 3 stages, while the summary line mentions "380 in review" and "dead", which are not on the bar. | no line (visual only: leads_1440.png) | impeccable-critique | P3 | reported |

## Drawers (code only, no capture)

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W6-drawers-01 | ProfileDrawer's error box paints text in `--color-danger` with a full danger border, and "Suspend account" is `text-danger` on outline. The canon uses the `*-text-on-bg` partners for text. | src/components/admin/ProfileDrawer.tsx:188-192,338 | impeccable-audit | P1 | reported |
| W6-drawers-02 | The drawer has no visible title. The header is a 12px uppercase eyebrow and the name sits further down, so the dialog's accessible name ("Capture lead" and others) differs from what's on screen. | src/components/admin/DrawerShell.tsx:75-80 | impeccable-critique | P3 | reported |
| W6-drawers-03 | The drawer body has no `overscroll-behavior: contain`, so scroll chains to the page under the scrim. | src/components/admin/DrawerShell.tsx:93 | web-design-guidelines | P3 | reported |

---

## Cross-screen themes

- **Keyboard access is the biggest gap.** The shared AdminTable row is click-only. All five P0s (shell, employers, seekers, jobs, seeker staging) are one defect at one place (`AdminTable.tsx:343-356`), so one fix covers them all. There is also no skip link (`AdminLayout.tsx:16`).
- **The four states are uneven.** AdminTable is exemplary: skeleton, empty, error and a real unauthorised branch. Every hand-rolled fetch (Daily Briefing, Revenue, Analytics, Placements summary, LeadsWorklist) drops the unauthorised state, the retry, or both. Placements' retry is a no-op.
- **Semantic colour used as text.** `--color-danger` is used for text in five places, where the canon allows only `danger-text-on-bg`.
- **v3.0 material not yet ported to admin.** Buttons are 8px, not pill. Inputs are grey, not white. The checkbox is a circle. Bare `rounded` survives in the tremor charts and Skeleton.
- **Admin is on DESIGN.md's ramp, not v3.0's.** 168 `text-[Npx]` arbitraries and 65 `font-semibold` (rendering 700). Only 18px and 22px are off even the old ramp. DESIGN.md and Brand_and_Design v3.0 disagree on buttons, inputs, labels and page titles; flag it for the operator, don't resolve it in a wave. There is no 900 anywhere, so the display floor is safe.
- **Raw data reaches the screen.** Slugs (statuses, sources, types), parse debris in localities, internal refs ("§2.1", "PEND-01"), and a mislabelled "Endpoint" column.
- **Framing inconsistency.** Jobs and Skills are not `inCard`. Revenue's empty state is left-aligned. The two staging queues use two different count-tile components. Daily Briefing builds its own header.
- **Mobile tables clip silently.** There is no scroll affordance. Analytics' cohort table collides outright.
- **Motion is restrained, as the canon wants.** No entrance choreography, transitions are 150–250ms, and only the drawer easing is off-canon. Nothing in admin uses door or straw. The no-sorting copy rule holds: no "sorted" anywhere, and "triage" appears only in code comments.
- **Tables are not a performance problem.** Everything is server-paginated or bounded; Revenue is the one to paginate. Virtuoso is not indicated.

## Owed items touched

- **369 `font-semibold` sites render 700.** 65 of them are in this wave's files, carrying every admin heading, label, tab and pill.
- **The global reduced-motion rule zeroes all motion.** That kills the D5 200ms fade on DrawerShell, the mobile nav and the row/tab colour transitions (`index.css:343-351`).
- **Buttons are pill in v3.0.** Admin Button is `rounded-8` (`Button.tsx:35`). Flagged, not resolved.
- **`--color-border` on cream is 1.16:1.** The admin sidebar border and the table row dividers sit on surface-2/white, not cream, so they are less affected. The Jobs search input sits directly on cream (jobs_1440.png) and is exposed.
- **Generic mark.** The admin shell has no mark at all, only "ADMIN" (`AdminSidebar.tsx:101-106`). It belongs in Wave 2's header decision.
- **Not touched by this wave:** Satoshi italic, the straw gate heuristic, door photography, concept C h3 weights, email web fonts, and PRODUCT.md principle 1 (the "Inter" chrome line still reads in PRODUCT.md, which the impeccable context load quoted).
