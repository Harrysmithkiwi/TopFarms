---
name: TopFarms
description: NZ farm labour marketplace — modern Kiwi trade tool aesthetic, one green ramp, straw on the seeker side, Satoshi throughout, cream ground
colors:
  bg: "#FAF8F1"
  surface: "#FFFFFF"
  surface-2: "#F3F5F0"
  surface-hover: "#F7F9F5"
  border: "#E5E8E2"
  border-strong: "#D0D5CC"
  text: "#12241A"
  text-muted: "#3F4C44"
  text-subtle: "#5C6A60"   # was #8A968D here while src/index.css shipped #5C6A60 — doc drift, corrected 2026-08-25
  text-on-brand: "#FFFFFF"
  text-on-dark: "#D6E7DC"
  divider: "#DFDCCF"
  straw: "#F0D679"
  straw-2: "#F7E9B4"
  brand: "#15803D"
  brand-accent: "#16A34A"
  brand-hover: "#15803D"
  brand-900: "#14532D"
  brand-50: "#E8F5EC"
  success: "#16A34A"
  success-bg: "#E8F5EC"
  warn: "#F59E0B"
  warn-bg: "#FEF3C7"
  danger: "#DC2626"
  danger-bg: "#FEE2E2"
  info: "#0EA5E9"
  info-bg: "#E0F2FE"
  ai: "#8B5CF6"
  ai-bg: "#F5F3FF"
typography:
  display:
    fontFamily: "Satoshi, ui-sans-serif, system-ui, sans-serif"
    fontSize: "48px"
    fontWeight: 700
    lineHeight: "56px"
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Satoshi, ui-sans-serif, system-ui, sans-serif"
    fontSize: "36px"
    fontWeight: 700
    lineHeight: "44px"
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Satoshi, ui-sans-serif, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: "28px"
    letterSpacing: "-0.01em"
  subtitle:
    fontFamily: "Satoshi, ui-sans-serif, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 700
    lineHeight: "24px"
    letterSpacing: "-0.005em"
  bodyLarge:
    fontFamily: "Satoshi, ui-sans-serif, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: "26px"
    letterSpacing: "0"
  body:
    fontFamily: "Satoshi, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: "24px"
    letterSpacing: "0"
  metric:
    fontFamily: "Satoshi, ui-sans-serif, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 700
    lineHeight: "28px"
    letterSpacing: "0"
  small:
    fontFamily: "Satoshi, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: "20px"
    letterSpacing: "0"
  label:
    fontFamily: "Satoshi, ui-sans-serif, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 700
    lineHeight: "16px"
    letterSpacing: "0.04em"
  micro:
    fontFamily: "Satoshi, ui-sans-serif, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 700
    lineHeight: "14px"
    letterSpacing: "0.04em"
  marketing-display:
    fontFamily: "Satoshi, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.5rem, 6.2vw, 4.6rem)"
    fontWeight: 700
    letterSpacing: "-0.02em"
  marketing-lead:
    fontFamily: "Satoshi, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.1875rem"
    fontWeight: 400
  marketing-intro:
    fontFamily: "Satoshi, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
  marketing-body:
    fontFamily: "Satoshi, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
  marketing-micro:
    fontFamily: "Satoshi, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
rounded:
  sm: "6px"
  md: "8px"
  lg: "12px"
  xl: "16px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  2xl: "48px"
components:
  button-primary:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.text-on-brand}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "40px"
  button-primary-hover:
    backgroundColor: "{colors.brand-hover}"
    textColor: "{colors.text-on-brand}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "40px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "40px"
  button-destructive:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.text-on-brand}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "40px"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    padding: "20px"
  input:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: "0 14px"
    height: "44px"
  pill-default:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.text-muted}"
    rounded: "{rounded.full}"
    padding: "0 10px"
    height: "24px"
  pill-brand:
    backgroundColor: "{colors.brand-50}"
    textColor: "{colors.brand-900}"
    rounded: "{rounded.full}"
    padding: "0 10px"
    height: "24px"
---

> **This file is the portal IMPLEMENTATION contract**, not the brand.
>
> Colour, typography, radius, elevation, badge and motion values come from
> **`docs/_canonical/Brand_and_Design.md`** (v3.0) and its token file
> `docs/_canonical/topfarms-tokens.css`. `src/index.css` is the live source and wins on any
> hex. Where this file states a value, it is quoting them — if it disagrees, they are right
> and this file is stale.
>
> Prose reconciled to v3.0 on 2026-12-12 (DECISIONS P4-1). The frontmatter `fontSize`
> entries are live: `scripts/design-gate.mjs` reads its type ramp from them.
>
> What lives HERE and nowhere else: the four required states, the authorisation boundary,
> §5 Accessibility, and the component contracts the `impeccable` skill audits.
>
> This file stays at `docs/DESIGN.md`. The `impeccable` skill auto-discovers it from `docs/`
> (CLAUDE.md §10), so moving it into `docs/_canonical/` would silently switch the design gate
> off. That was considered and rejected on 2026-08-25 — see `docs/design/AUDIT.md` §11.

# Design System: TopFarms

## 1. Overview

**Creative North Star: "The Farm Office."**

TopFarms is the visual register of a respected farm advisor's daily software — clean, dense, trusted, present. It sits in a Kiwi farmer's daily kit alongside Xero (accounting), LIC MINDA (herd management), Halter (collars), FarmIQ (records), Gallagher (fencing). Those tools share a posture: confident clarity, a calm ground, a single action colour, density done right. TopFarms speaks the same posture: one green for action, straw for the worker's side, Satoshi carrying every word.

The "warmth" of a Kiwi farm-sector product comes through content (real job counts, real NZ-specific copy like "8/2 roster" and "relief milking") and the cream ground — never through decorative chrome. Sepia, rustic texture and rolling-hills-at-sunset gradients stay banned (`docs/PRODUCT.md`, DECISIONS D6). It also rejects the generic B2B SaaS register (Salesforce / Monday / HubSpot bloat, glassmorphism, purple-blue gradients, "innovative platform" hero copy) and the slick tech-bro startup register (purple/pink gradients, wave animations, "leveraging AI to revolutionise" copy).

**Key Characteristics** (values in `Brand_and_Design.md`):
- One action green, four tonal steps; straw is a fill on the seeker side only
- Cream ground on every surface; cards and inputs stay white on it
- Satoshi only, at 400 / 500 / 700 / 900
- Flat by default — borders and spacing signal hierarchy; shadows answer state
- 4pt spacing grid; five radii (`8` `12` `16` `door` `pill`), and the portals never use `door`
- Mobile-excellent for seekers (44px tap targets), desktop-primary for employers

**What this system governs.** There is one design system (CLAUDE.md §10, ruled 2026-08-25, moved to concept C on 2026-12-09). This file is its implementation contract for the three gated portals — admin, employer, seeker — and for any state, authorisation or accessibility concern wherever it sits. Marketing layout and voice live in `docs/design/MARKETING-DESIGN.md`; a visual finding on a marketing surface is judged against `Brand_and_Design.md` like any other.

**The gate is not only visual.** A screen that renders perfectly and leaks data fails. Authorisation, auth states, and state coverage are part of this contract, not adjacent to it. See §5 Required states.

## 2. Colors

Every hex, token name and contrast ratio lives in `Brand_and_Design.md` §Colour tokens; the frontmatter above mirrors them. This section keeps only the rules for choosing between them.

### Primary
One green **hue**, four tonal steps. Which step you reach for is decided by whether the thing
is TEXT, because the brightest step fails AA as text.

- **Brand** (`--color-brand`, `#15803D`): primary button fill, links, and **any green text**.
- **Brand Accent** (`--color-brand-accent`): icons, focus rings, the logo, decorative fills.
  **Non-text only.** `scripts/contrast.mjs` polices that line by name.
- **Brand 900** (`--color-brand-900`): display bands, dark panels, and primary:hover.
- **Brand 50** (`--color-brand-50`): selected states, success pills, subtle brand fills.

### Straw
A second hue, **fill only, seeker side only** (DECISIONS D3): role doors, the selected role in
sign-up, seeker highlight panels. Never on Find work or Post a job. Never text on a light
ground. Text on straw is ink or `Brand 900`; the focus ring on straw is ink.
`npm run design-gate` hard-fails a violation.

### Neutral
- **Ground** (`--color-bg`): cream, on every surface.
- **Surface** (`--color-surface`): white — cards, panels, sheets, popovers, **inputs**.
- **Surface 2** (`--color-surface-2`): table headers and meta chips. Not an input fill.
- **Border** (`--color-border`): 1px borders and the input edge.
- **Border Strong** (`--color-border-strong`): hover borders on interactive surfaces.
- **Divider** (`--color-divider`): dividers only, never an input boundary.
- **Text / Text Muted / Text Subtle**: ink, ink-2, and placeholders or disabled-by-intent.

### Semantic
Success, warn, danger, info and AI each carry a fill, a `-bg` tint and an AA-safe
`-text-on-bg` partner. Text on a tint is always the partner, never the fill.

### Named Rules

**The One-Green Rule.** Green is the only action colour. `Brand 900` (`#14532D`) is the display colour, dark bands and primary:hover, so a `Brand 900` headline beside a `Brand` button is correct (Brand_and_Design v3.0). What stays forbidden is two green *actions* competing in one area.

**The No-Brown Rule.** If something looks brown, it is wrong. The v1 earth palette and the v13 sand tones stay retired; cream is one value, not a return of that family.

**The Sparing-Status Rule.** Status colours (Warn / Danger / Info / AI) are used sparingly. A dashboard with three red badges and four amber warnings at once is a screen failing to prioritise.

**The Tinted-Neutral Rule.** No `#000`, no `#fff` for text, no black shadow. Ink and the shadow tint carry the brand's green undertone onto every surface.

## 3. Typography

**Satoshi, one family** (DECISIONS D2), self-hosted and fetched at build time — never commit
the font files (D2a). Mono is the system stack, for IDs and code only (P1-3). Weights and the
display floor are in `Brand_and_Design.md` §Typography:

- **900** display only — marketing H1/H2, app page titles, empty-state headlines. Never under 28px. Tracking −0.03em.
- **700** buttons and card titles.
- **500** labels.
- **400** body. Tracking 0.

No other weight, and no italic for emphasis in UI.

### Hierarchy
The frontmatter steps are the size ramp `scripts/design-gate.mjs` checks literals against.
Its weights and tracking predate v3.0; on weight and tracking, canon wins.

- **Display** (48/56): large headlines in portal surfaces. 900.
- **Headline** (36/44): page titles. One per screen. 900.
- **Title** (20/28): modal and dashboard widget headers. 700.
- **Subtitle** (17/24): card titles, applicant card headers. 700.
- **Body Large** (17/26): long-form reading copy on detail pages. 400.
- **Body** (15/24): default UI text. 400. Inputs are 16px below `md` (R1).
- **Metric** (24/28, `tabular-nums`): the one big number in a KPI or summary card. Not a
  heading — a figure. Always tabular so a column of them aligns. 700.
- **Small** (13/20): metadata, timestamps, tertiary info. 400.
- **Label** (12/16): eyebrow labels, badge text, table headers. 500.
- **Micro** (11/14): tags, badges, dense metadata — the floor. Shipped as the `text-micro`
  token. **Scope it to fragments**: an uppercase sentence at 11px is outside this step, not an
  instance of it.

**Page titles by surface class.** Admin ships 20px across all 11 screens via
`AdminPageHeader`, which is correct for dense internal tooling and is the declared value there:

| Surface | Page title | Colour |
|---|---|---|
| Admin — dense internal tooling | **Title, 20/28** | `--color-text` |
| Employer / seeker — dashboards, lists, detail | **Headline, 36/44** | see below |
| Any portal — wizards and multi-step flows | **Title, 20/28** | see below |

Two tiers, because a wizard already carries a step indicator and its own progress chrome; the
title does not have to shout over them. A dashboard's title is the only orienting element on
the page. A 20px title is not display, so it is Satoshi 700, not 900 (the 28px floor).

**Page-title colour is set by audience, not by surface.** Seeker-facing titles are
`--color-brand-900`; employer- and admin-facing titles inherit `--color-text`. Shipped
consistently on every seeker and employer page; recorded rather than changed.

**The theme is the authority on what a step *is*.** `src/index.css` wins on any token, the
same way it wins on any hex. `--text-micro` (11/14) and `--text-label` (13/16) are declared
there; this ramp documents them rather than competing with them. Known open discrepancy:
`--text-label` sets 13/16 while Small above is 13/20 — same size, different leading, two
different jobs. Reconcile deliberately, not by editing one of them in passing.

**Marketing type** (display `clamp()` sizes, body L) is in `Brand_and_Design.md` §Typography
and `docs/design/MARKETING-DESIGN.md`. Same family, same weights.

### Named Rules

**The One-Family Rule.** Satoshi is the only typeface. Every retired face is listed in `Brand_and_Design.md` §Retired. No italic for emphasis — use weight (400 → 700), not slant.

**The Display Rule.** `--font-display` resolves to Satoshi; display means weight 900, never under 28px, tracking −0.03em. Display is for marketing H1/H2, app page titles at 28px and up, and empty-state headlines — **never a card title, label, table header, chip or button**. `tests/display-face-floor.test.ts` holds the floor as a ratchet that only falls (P1-4).

**The Tabular-Numbers Rule.** Numbers in tables, match scores, salary bands, and counters use `font-variant-numeric: tabular-nums`. Variable-width digits in dense data displays look amateur.

**The 70ch Rule.** Body copy never exceeds 70ch measure. Long-form content uses a 65–70ch column even when the container is wider.

**The No-Subtitle Rule.** Do not add subtitles, helper text, or descriptive copy beneath
headings, labels, cards, or settings by default. Prefer one concise, self-explanatory heading
or label. Only add supporting copy when it is necessary to prevent misunderstanding or error,
and **never use it to restate the heading**.

Applies to the **gated portals — admin, employer, seeker**. Marketing copy follows
`docs/design/MARKETING-DESIGN.md`.

The test is whether removing the line loses information. "Review your profile / Check your
details before completing your profile" loses nothing — the second line is the first line
again. "Verify your identity / you can complete these later" loses something real: without it
the step reads as mandatory. Keep the second kind, and keep only the clause that does the
work — not the sentence it arrived in.

Copy that survives this rule is usually one of: a constraint the UI cannot show
("Select all that apply"), a consequence ("Nothing goes live until you approve it here"), a
privacy disclosure, or a non-obvious interaction ("Click a row to open the employer").
Motivation ("Verified employers get more trust") and restatement are not reasons.

## 4. Elevation

**Flat by default.** Depth is signalled through borders and spacing, not through shadows. A shadow is a *response* to a state change (hover, modal open, dropdown open) — never a default decoration.

### Shadow Vocabulary
Four levels, values in `Brand_and_Design.md` §Layout & shape, tokens in `src/index.css`:

- **flat** — 1px border, no shadow. The default.
- **raised** (`shadow-raise`, also `shadow-sm`) — subtle lift; interactive cards on hover.
- **floating** (`shadow-float`, also `shadow-lg`) — dropdowns, popovers, menus.
- **overlay** (`shadow-overlay`, also `shadow-xl`) — dialogs and sheets only.

Every shadow is tinted `rgb(11 31 16 / *)`, never black. Tailwind's own `shadow-*` names are
redefined in `@theme` to these values, so no call site can reach a black one.

### Named Rules

**The Flat-By-Default Rule.** Surfaces are flat at rest. A shadow on a default state means the system has fallen back to "make it look more important by lifting it" — diagnose what hierarchy signal is missing instead.

**The Border-Not-Shadow Rule.** Card hierarchy is signalled by `Border` → `Border Strong` transitions on hover, not by shadow appearance. Shadows are reserved for true elevation events (dropdown opens above content, modal lifts above page).

## 5. Components

Motion for every component below: the canon curve `--ease-out`
(`cubic-bezier(0.23, 1, 0.32, 1)`), under 300ms, transitions that name their properties
(never `transition-all`), no entrance choreography in the portals, and under reduced motion no
transforms — opacity fades only. Values in `Brand_and_Design.md` §Motion.

### Buttons
`Button.tsx`, or `buttonClasses()` for a `<Link>` styled as one — never a hand-rolled pill.
- **Shape:** all pill (`rounded-full`), Satoshi 700.
- **Sizes:** `lg` 54px · `md` 44px · `sm` 36px. `sm` renders 44px below `md`, where the pointer is a thumb (R2).
- **Primary:** `Brand` fill, white text, hover `Brand 900`. The single CTA per screen. Find work and Post a job are always green, never straw.
- **Outline (secondary):** white with a 1px border, `Text` text; hover fills `Surface Hover`.
- **Ghost:** transparent, `Text` text, no border; hover fills `Surface 2`. Tertiary action.
- **Press:** `scale(0.97)` on `:active`, motion-safe only.
- **Focus:** 2px `Brand` outline, 2px offset. Never removed.
- **Transitions:** `color, background-color, border-color, scale`, 150ms on `--ease-out`.
- **Pending:** `<Button pending>` — see Pending below.

### Cards
- **Shape:** radius 12 (`rounded-12`)
- **Background:** `Surface` (white) on the cream ground
- **Border:** `1px solid Border` default; transitions to `Border Strong` on hover (interactive cards only)
- **Internal Padding:** 20px default, 24px feature cards, 16px compact list rows
- **Shadow Strategy:** None at rest. Hover-only `raised` for interactive cards.
- **Concentric radius:** a nested corner is the outer radius minus the padding, so an inner element sits on 8.

### Required states

Every component that fetches, submits, or depends on a session ships all four. A component with only its happy path is unfinished, not unpolished — treat a missing state as a functional defect with a bug's priority, not a polish item.

- **Loading** — skeleton matching the settled layout's shape, never a centred spinner. Layout must not shift on resolve.
- **Empty** — teaches the interface and names the next action. "No system alerts in the last 24 hours" in a tall blank card reads as *failed to load*, not *all clear*. If the empty state is good news, it must look like good news.
- **Error** — says what failed and what to do. One signal per failure; never a toast and an inline banner for the same error.
- **Unauthorised** — the state a signed-in user hits when their role doesn't permit this surface. Resolve role before deciding: render the access-denied view, never a redirect that bounces back to where the user started, and never a flash of the protected view first.

Client-side gating is presentation. **The security boundary is the data layer** (`_admin_gate()` for admin RPCs; RLS elsewhere). A component may assume the server refuses — it may never be the only thing refusing.

### Accessibility

Accessibility is **part of the gate, and it blocks** — not a parallel concern that runs
alongside it. §1 already says a screen that renders perfectly and leaks data fails; the same
logic applies to a screen a keyboard cannot reach. A surface with an accessibility defect in
the blocking set below is not signed off.

**Accessibility is filed by dimension, not by route** (`CLAUDE.md` §10). An *accessibility*
finding is filed wherever it is found — marketing, auth or portal. A screen reader does not
know which surface a page is on.

Two gates, deliberately split by what a machine can see:

- **Mechanical** — `tests/e2e/a11y.spec.ts` runs axe-core over routes × 2 widths. Serious and
  critical violations fail the build; moderate is logged for the ratchet.
- **Judgement** — the design critique owns what axe is blind to. This is not redundant: axe
  checks that an `h1` exists and that present headings are ordered, but **not** that content
  regions have headings at all. The admin landing screen passed every mechanical check while
  carrying one `h1` and zero `h2`–`h6` across six regions.

**Blocking.** A surface does not pass with any of these outstanding:

| | |
|---|---|
| Contrast | WCAG AA — 4.5:1 body, 3:1 at ≥24px or ≥19px bold |
| Focus | Every focusable element takes a visible indicator, ≥3:1 against its own background |
| Accessible name | Every interactive element and every chart surface has one |
| Heading structure | One `h1`, and a heading for each region of content |
| Overflow | No horizontal scroll at 360px |
| Loading | Every skeleton pairs with one polite live region — `aria-hidden` shapes alone are silent |

**Ratchet, not blocking yet.** Real, tracked, fixed as surfaces are touched — never widened:
44×44px tap targets (the admin rail ships 40px portal-wide, so this is a layout change, not a
patch); `scope` and `<caption>` on data tables; `aria-hidden` on decorative icons; skip links.

**Measure it properly or don't file it.** A contrast walker that reads colour strings resolves
this repo's `oklch()` and `color-mix()` tokens to `#000000` and fabricates failures — normalise
through a canvas and composite ancestor backgrounds. A focus ring sampled immediately after
`Tab` catches the rail's 150ms `transition-all` mid-animation and reads ~1.77:1 against a
settled 4.57:1. Both traps have burned a run already; both are recorded in
`.impeccable/critique/ignore.md`.

### Breakpoints

No breakpoints are declared in `@theme`, so Tailwind v4 defaults are the contract: `sm` 640px, `md` 768px, `lg` 1024px, `xl` 1280px, `2xl` 1536px. Don't add `--breakpoint-*` tokens to redeclare them.

- **`md` (768px) is the structural breakpoint.** Every navigation changes shape here and nowhere else — sidebar rail ↔ drawer (`AdminSidebar.tsx:179`, `Sidebar.tsx:35`), nav links ↔ hamburger (`Nav.tsx:70,161`), auth split-panel ↔ single column (`AuthLayout.tsx:19,60`). A layout that restructures at any other breakpoint is drift.
- **`sm` and `lg` are content reflow only** — column counts, gaps, type scale. They never change what navigation exists.
- **`xl` and `2xl` are unused.** Two `xl:` occurrences exist in the whole codebase, both in `AdminAnalytics.tsx` (194, 205), where every other two-column grid in the product uses `md:`. Treat a new `xl:` or `2xl:` as a finding, not a choice.

### Inputs
- **Shape:** radius 8 (`rounded-8`), 46px minimum height
- **Background:** `Surface` (white) — never `Surface 2`
- **Border:** `1px solid Border`; `Brand` on focus, plus the 2px `Brand` focus outline at 2px offset. Never edged with the divider.
- **Text:** 16px below `md` so iOS does not zoom the page on focus (R1); the ramp's Body from `md` up.
- **Padding:** 0 12px
- **Label:** above the field, Satoshi 500, never placeholder-as-label
- **Error State:** `Danger` border, message below the field in `danger-text-on-bg`, linked by `aria-describedby`

### Textarea
`Textarea.tsx`: the Input contract — white fill, radius 8, 1px `Border`, 16px below `md`,
label above, linked error and helper text — plus an optional character counter linked to the
field, for any text with a `maxLength`.

### Toggle
`Toggle.tsx` (Radix Switch): a 44×24 pill track. **Off is outlined** — white track, a
1.5px `Text Subtle` edge and a small dark thumb — so the off state reads on cream without
colour; on is a `Brand` track with a larger white thumb. The hit area reaches 44px through a
pseudo-element, so the visual size stays compact. Label beside it, clickable.

### Checkbox
`Checkbox.tsx`: a 22px rounded square (radius 8 at this size still reads as a square, not a
radio), 1.5px edge, `Brand` fill with a white tick when checked. 44px hit area via a
pseudo-element.

### Pills / Badges
Two families only (`Brand_and_Design.md` §Components):
- **Status pills** — fully rounded, a semantic `-bg` tint with its `-text-on-bg` partner. `Brand 50` with `Brand 900` text for selected / active.
- **Meta chips** — `Surface 2` with `Text Muted`, always. Job attributes are facts, not signals.

### Pipeline Stage Pills (applicant dashboard only)
| Stage | Background | Text |
|---|---|---|
| New | `Info BG` | `info-text-on-bg` |
| Reviewed | `Surface 2` | `Text Muted` |
| Interviewed | `Brand 50` | `Brand 900` |
| Shortlisted | `Warn BG` | `warn-text-on-bg` |
| Offered | `Success BG` | `success-text-on-bg` |
| Declined | `Danger BG` | `danger-text-on-bg` |

### Match Score Circles (signature component)
The single most identifying component in the product, and **employer-side only**.
`v11-DIRECTIVE` §1.4: employers see numeric match scores; the worker never sees a score for
themselves. A seeker sees `MatchBand` — a word (Strong, Good, Possible) against a named job.
Do not "unify" the two.

- **Sizes:** 56px on list rows, 88px on detail pages
- **High (80–100%):** `Brand` ring, `Text` number
- **Mid (60–79%):** `Warn` ring, `Text` number
- **Low (<60%):** `Danger` ring, `Text` number
- **Number typography:** Satoshi (`font-body`, never display — it is a figure, not a heading), `tabular-nums`, size scales with the circle

### Navigation (top nav)
- **Default variant:** `Surface` (white) with `1px solid Border` bottom border, 56px tall, sticky top
- **Logo:** the stroked leaf in `Brand Accent` and the wordmark "TopFarms" in Satoshi 700, followed by a full stop in `Brand Accent` (`Brand_and_Design.md` §Logo)
- **Nav links:** Satoshi 500 / 15px / `Text Muted` default, `Text` on hover
- **Active state:** `Text` with a 2px `Brand` underline
- **Primary CTA in nav:** `Button` primary

### Wizard / Onboarding Card (signature pattern)
- **Container:** centred single-column card, 560px max-width, on the cream ground
- **Top:** `StepIndicator` (below)
- **Card:** `Surface` background, 32px padding, radius 16 (`rounded-16`) — never `door` in a portal
- **Optional right panel** (desktop ≥1024px, 40/60 split): contextual hint card or subtle landscape photograph — never a full-bleed dark colour

### StepIndicator
`StepIndicator.tsx`: an ordered list, with `aria-current="step"` on where the user is.
- **Done:** `Brand` fill with a tick.
- **Current:** white with a 2px `Brand` ring and its number.
- **Future:** white with a `Border Strong` edge, which reads on cream.
- **Under `sm`:** the circles shrink and the names hide, so a "Step N of M · Name" line in `Text Muted`, Satoshi 500 / 13px, carries the words. Numbers are `tabular-nums`.

### Dialog / Sheet
`Dialog.tsx` is the one modal surface. Raw dialogs — a `role="dialog"`, `aria-modal`, or a
direct Radix dialog import anywhere else — are banned by `tests/shared-primitives-ratchet.test.ts`.
- **Behaviour** is Radix: focus moves in, Tab is trapped, Escape closes, focus returns to the trigger, the page behind is inert.
- **Material:** an ink scrim, never black; a white panel at radius 16 with the `overlay` elevation.
- **Motion:** 200ms in, 150ms out, `scale(0.97)` → 1 plus a fade, on `--ease-out`. `Sheet` slides, 240ms. Reduced motion is a fade only.
- **`tone="destructive"`** for irreversible actions (archive, delete): role `alertdialog`, no dismiss on an outside click, no corner close — Cancel is the way out.

### Pending
`Pending.tsx` is the one way to show work in progress.
- **Timing:** the spinner appears only after 200ms and, once shown, holds at least 400ms. Fast work shows nothing; a fast save never looks like a failure.
- **Announcement:** `role="status"`, `aria-live="polite"`, always mounted, so the label is not lost.
- **Reduced motion:** the spinner pulses instead of spinning (`.tf-spin`).
- **`animate-spin`** is banned outside `Pending.tsx` (`tests/shared-primitives-ratchet.test.ts`).
- **On a button:** `<Button pending>`.
- **First page loads still prefer a skeleton** (Required states, above); `Pending` is for work inside a settled layout.

### Stripe PaymentForm (constraint-flagged component)
Stripe Elements `appearance.variables` API requires literal hex strings — it does not parse CSS custom properties, and Satoshi cannot reach Stripe's iframe, so it uses the system sans. `src/components/stripe/PaymentForm.tsx` therefore carries hex values directly, mirroring the tokens:

```ts
appearance: {
  variables: {
    colorPrimary: '#15803D',     // brand
    colorBackground: '#FFFFFF',  // surface
    colorText: '#12241A',        // text
    colorDanger: '#DC2626',      // danger
    fontFamily: 'ui-sans-serif, system-ui, sans-serif',
  },
  // input border '#E5E8E2' (border); focus border '#16A34A' (brand-accent)
}
```

It is one of the sanctioned exceptions in `scripts/design-gate.mjs`. Update it by hand when a token moves.

## 6. Do's and Don'ts

### Do:
- **Do** use green as the only action colour, at the right step: `Brand` for fills, links and green text; `Brand Accent` for non-text only.
- **Do** keep straw a fill on the seeker side: role doors, the selected role in sign-up, seeker highlight panels. Text on straw is ink or `Brand 900`; the focus ring on straw is ink.
- **Do** put cream under every surface, with white cards and inputs on it.
- **Do** use Satoshi at 400 body, 500 labels, 700 buttons and card titles, 900 display only — never under 28px, tracking −0.03em.
- **Do** use `font-variant-numeric: tabular-nums` for any number that appears in a table, salary band, match score, or counter.
- **Do** use the five radii only: `8` inputs and in-card chips, `12` cards, `16` modals and large panels, `door` on role doors and marketing/auth panels, `pill` buttons and badges.
- **Do** signal hierarchy through borders and spacing, not shadows. Shadows are reserved for state changes.
- **Do** keep tap targets ≥44×44px on mobile. Seeker primary device is mobile.
- **Do** preserve focus rings on every interactive element — 2px `Brand` outline, 2px offset; ink on straw, white on the deep green.
- **Do** use `--ease-out`, keep portal motion under 300ms, name the properties you transition, and press at `scale(0.97)`.
- **Do** respect `prefers-reduced-motion: reduce`: no transforms, opacity fades only.
- **Do** use the shared primitives — `Button`, `Dialog`, `Pending`, `Input`, `Textarea` — rather than raw elements.
- **Do** lead with content that's specific to the NZ farm sector — "8/2 roster", "relief milking", "calf-rearing season", real job counts, real testimonials. The chrome is the chrome; the warmth is the content.
- **Do** trust real product screenshots over marketing illustrations. A live filterable job search beats a stylised vector farm scene.
- **Do** ship loading, empty, error and unauthorised states with the component, in the same commit. A follow-up ticket for states is a state that never ships.

### Don't:
- **Don't** use brown. If a surface reads as brown / warm-earth instead of green or cream, a retired value is leaking — track it down.
- **Don't** use any typeface but Satoshi, or load a monospace face. The retired list is in `Brand_and_Design.md` §Retired.
- **Don't** use any weight but 400 / 500 / 700 / 900, or 900 under 28px.
- **Don't** use straw on Find work or Post a job, as text on a light ground, or anywhere outside the seeker side.
- **Don't** use `door` in a portal, or any radius off the five steps.
- **Don't** use a black shadow (`rgba(0,0,0,*)`) anywhere.
- **Don't** fill an input with `Surface 2` or edge it with the divider.
- **Don't** use italics for emphasis in UI. Use weight (400 → 700).
- **Don't** use `transition-all`, bounce / elastic / spring easing, or entrance choreography in the portals.
- **Don't** use a raw dialog or `animate-spin`; `tests/shared-primitives-ratchet.test.ts` fails on both.
- **Don't** use sepia, rolling-hills-at-sunset gradients, smiling-farmer-with-arms-crossed stock photography, drone-overhead-of-paddock cliches, or any other stock agricultural branding tells.
- **Don't** use glassmorphism, purple-blue gradients, or any other generic B2B SaaS register (Salesforce / Monday / HubSpot direction).
- **Don't** add shadows to default-state surfaces. Shadows are responses to state, not decoration.
- **Don't** mix `Brand` and `Brand 900` as competing elements in the same surface area.
- **Don't** write a hex literal outside `src/index.css`. The sanctioned exceptions are named in `scripts/design-gate.mjs`.
- **Don't** use a retired token name (`text-soil`, `bg-moss`, `border-fog`, `bg-cream`, `bg-mist`, `text-hay` and the rest). The v1 aliases were removed in Phase 6.
- **Don't** add a "Layout Principles" or "Motion" or "Responsive Behavior" section to this doc. The six-section spec is fixed; layout/motion guidance lives inline in the relevant sections (Components / Elevation).
- **Don't** "improve" Satoshi by suggesting Geist, Söhne, Mona Sans, or any other-tech-startup display font. The typeface is a locked decision (DECISIONS D2), not a default to be optimised away.
- **Don't** "improve" the hex palette by suggesting OKLCH conversions during audit. Hex is the canonical format for this project — `Brand_and_Design.md` is authoritative. OKLCH equivalents may live in agent-internal calculations but never in the codebase.
- **Don't** suggest replacing the palette with a three-or-four-colour scheme. One action green, plus straw as a seeker-side fill, is locked.
- **Don't** treat percentage deltas, rates, or scores as safe to display without their denominator. `100%` on n=2 and `↓100%` on a base of 1 are true and worthless. Below a meaningful base, render the raw figures or nothing.
- **Don't** show a seeker a numeric match score for themselves (`v11-DIRECTIVE` §1.4).
- **Don't** rely on a client-side role check as the security boundary. If the only thing stopping a seeker reading admin data is a React component, that screen fails this system regardless of how it looks.
