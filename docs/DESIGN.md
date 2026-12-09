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
    fontWeight: 600
    lineHeight: "56px"
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Satoshi, ui-sans-serif, system-ui, sans-serif"
    fontSize: "36px"
    fontWeight: 600
    lineHeight: "44px"
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Satoshi, ui-sans-serif, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 600
    lineHeight: "28px"
    letterSpacing: "-0.01em"
  subtitle:
    fontFamily: "Satoshi, ui-sans-serif, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 600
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
    fontWeight: 600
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
    fontWeight: 600
    lineHeight: "16px"
    letterSpacing: "0.04em"
  micro:
    fontFamily: "Satoshi, ui-sans-serif, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 600
    lineHeight: "14px"
    letterSpacing: "0.04em"
  marketing-display:
    fontFamily: "Satoshi, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.5rem, 6.2vw, 4.6rem)"
    fontWeight: 600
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
> **v3.0 (2026-12-09):** the frontmatter above is on v3.0. The prose below still names Inter,
> Newsreader, `#FAFBF9` and pre-v3.0 radii in places; those lines are stale and v3.0 wins.
> Phase 3 rewrites them wave by wave. The `fontSize` entries are live: `scripts/design-gate.mjs`
> reads its type ramp from them.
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

TopFarms is the visual register of a respected farm advisor's daily software — clean, dense, trusted, present. It sits in a Kiwi farmer's daily kit alongside Xero (accounting), LIC MINDA (herd management), Halter (collars), FarmIQ (records), Gallagher (fencing). Those tools share a posture: confident clarity, near-white backgrounds, single accent, density done right. TopFarms speaks the same posture, with one bright green doing all the brand work and Inter carrying every word.

This system explicitly rejects the craft-magazine, sepia, cream-background register that the v1.0 brand attempted. The "warmth" of a Kiwi farm-sector product comes through content (real farm photos, real job counts, real NZ-specific copy like "8/2 roster" and "relief milking") — never through chrome (no sepia filters, no rustic-shed clichés, no rolling-hills-at-sunset gradients). It also rejects the generic B2B SaaS register (Salesforce / Monday / HubSpot bloat, glassmorphism, purple-blue gradients, "innovative platform" hero copy) and the slick tech-bro startup register (purple/pink gradients, wave animations, "leveraging AI to revolutionise" copy).

**Key Characteristics:**
- One brand green (`#16A34A`) carries every accent decision
- Near-white background (`#FAFBF9`), true white surfaces, deep forest green for occasional dark surfaces
- Inter throughout — display, body, labels, code-equivalents — at a disciplined 6-step weight ladder
- Flat by default — borders + spacing signal hierarchy, not shadows
- 4pt spacing grid, 8px input/button radius, 12px card radius, fully-rounded pills
- Tinted-toward-green neutrals (the `#FAFBF9` bg has a deliberate green whisper)
- Mobile-excellent for seekers (44px tap targets), desktop-primary for employers

**What this system governs.** This is the canon for the three gated portals: admin, employer, seeker. It does **not** govern public marketing surfaces (`Home`, `ForEmployers`, `Pricing`, `legal/`, `src/components/landing/`), which follow `docs/design/v11-DIRECTIVE.md` — a deliberately different world of cream and Archivo/Bricolage. **The two canons are both correct and must never be crossed.** Marketing is settled work: do not audit it, restyle it, or apply these tokens to it. If an audit surfaces a finding on a marketing surface, discard it.

**The gate is not only visual.** A screen that renders perfectly and leaks data fails. Authorisation, auth states, and state coverage are part of this contract, not adjacent to it. See §5 Required states.

## 2. Colors

A disciplined single-accent palette: one green, three shades, tinted neutrals around it.

### Primary
One green **hue**, four tonal steps. Which step you reach for is decided by whether the thing
is TEXT, because the brightest step fails AA as text and always did.

- **Brand** (`#15803D`): primary button fill, links, and **any green text**. 5.02:1 on white,
  4.83:1 on the page background. This token held `#16A34A` until 2026-08-25 and the codebase
  worked around it by filling every CTA from `brand-hover` instead — the right rule under the
  wrong name.
- **Brand Accent** (`#16A34A`): icons, focus rings, the leaf in the logomark, decorative
  fills. **Non-text only** — 3.30:1 on white, which clears the 3:1 non-text threshold and
  fails the 4.5:1 text one. `scripts/contrast.mjs` polices that line by name and will reject
  it on anything it cannot identify as an icon.
- **Brand 900** (`#14532D`): display headings, dark bands, and the hover for `Brand`. Dark
  nav, hero-on-dark sections, the AuthLayout left panel. 8.78:1 on the page background. This
  was `#0F3D22`, which is retired.
- **Brand 50** (`#E8F5EC`): Subtle brand fill. Selected row highlight, chip background, hover background for branded list rows.

### Neutral
- **Page Background** (`#FAFBF9`): Default page background. Near-white with a deliberate whisper of green (chroma toward the brand hue). Replaces v1 cream.
- **Surface White** (`#FFFFFF`): True white. Card and panel backgrounds, modal backgrounds.
- **Surface Hover** (`#F7F9F5`): Hover state for cards and interactive list rows. New v2 token; v1 had no equivalent.
- **Surface 2** (`#F3F5F0`): Input field backgrounds, chip fills, subtle zoning.
- **Border** (`#E5E8E2`): Default border for cards, inputs, dividers.
- **Border Strong** (`#D0D5CC`): Emphasised borders, table rows, dividers needing more weight.
- **Text** (`#0B1F10`): Primary text. Near-black with the faintest green undertone (matches tinted-neutral doctrine).
- **Text Muted** (`#5B6B5F`): Secondary text, labels, metadata.
- **Text Subtle** (`#8A968D`): Tertiary text, placeholders, timestamps.

### Semantic
- **Warn** (`#F59E0B`): Warnings, featured badges, mid match scores (60–79%).
- **Warn BG** (`#FEF3C7`): Warning background tints.
- **Danger** (`#DC2626`): Errors, low match scores (<60%), destructive actions.
- **Danger BG** (`#FEE2E2`): Error background tints.
- **Info** (`#0EA5E9`): Info messages, contact-released indicators, neutral alerts.
- **Info BG** (`#E0F2FE`): Info background tints.
- **AI** (`#8B5CF6`): AI insight boxes, match-score explanations, Claude-generated content.
- **AI BG** (`#F5F3FF`): AI insight backgrounds.

### Named Rules

**The One-Green Rule.** Brand Green is the only accent. Never mix `Brand`, `Brand Hover`, and `Brand 900` as competing elements in the same surface — choose one per area. `Brand 900` is for dark backdrops, not for headlines next to a `Brand` button.

**The No-Brown Rule.** If something looks brown, it is wrong. The v1 soil/moss/fern/meadow/hay palette is fully retired; if a colour reads as warm-earth instead of green, an alias is leaking.

**The Sparing-Status Rule.** Status colours (Warn / Danger / Info / AI) are used sparingly. A dashboard with three red badges and four amber warnings at once is a screen failing to prioritise.

**The Tinted-Neutral Rule.** No `#000`, no `#fff` for text. `Text` is `#0B1F10` (near-black with green undertone), backgrounds are `#FAFBF9` (near-white with green whisper). The chroma toward brand hue is the brand making contact with every surface, not a stylistic flourish.

## 3. Typography

**Display Font:** Inter (variable)
**Body Font:** Inter (variable)
**Label Font:** Inter (variable, semibold + tracked)
**Mono Font:** JetBrains Mono (with DM Mono fallback for code snippets)

**Character:** One sans-serif family doing every job at a disciplined weight ladder. Inter chosen because Kiwi farmers already use Xero (which uses Inter) — the type is familiar in their daily kit, not foreign. Used at 400 (body) and 600 (display, headline, title, label) only. No 300, no 800, no italics-for-emphasis-in-UI.

### Hierarchy
- **Display** (600, 48/56, -0.02em): Large headlines in PORTAL surfaces. No longer used on the public landing page, which moved to the marketing ramp below on 2026-08-19.
- **Headline** (600, 36/44, -0.02em): Page titles, major section headers. One per screen.
- **Title** (600, 20/28, -0.01em): Card titles, modal titles, dashboard widget headers.
- **Subtitle** (600, 17/24, -0.005em): Subsection headers, applicant card headers.
- **Body Large** (400, 17/26): Long-form reading copy on landing and detail pages.
- **Body** (400, 15/24): Default UI text. The workhorse.
- **Metric** (600, 24/28, `tabular-nums`): The one big number in a KPI or summary card. Not a
  heading — a figure. Always tabular so a column of them aligns.
- **Small** (400, 13/20): Metadata, timestamps, tertiary info.
- **Label** (600, 12/16, 0.04em, UPPERCASE): Eyebrow labels, badge text, table headers.
- **Micro** (600, 11/14, 0.04em): Tags, badges, dense metadata — the floor. Shipped as the
  `text-micro` token since Phase 5.2. **Scope it to fragments**: an uppercase sentence at 11px
  is outside this step, not an instance of it.

**Page titles by surface class.** Headline (36/44) is the ramp's page-title step, and no gated
portal uses it. Admin ships 20px across all 11 screens via `AdminPageHeader`, which is correct
for dense internal tooling and is hereby the declared value there:

| Surface | Page title | Colour |
|---|---|---|
| Admin — dense internal tooling | **Title, 20/28** | `--color-text` |
| Employer / seeker — dashboards, lists, detail | **Headline, 36/44** | see below |
| Any portal — wizards and multi-step flows | **Title, 20/28** | see below |

Two tiers, because a wizard already carries a step indicator and its own progress chrome; the
title does not have to shout over them. A dashboard's title is the only orienting element on
the page.

**Page-title colour is set by audience, not by surface.** Seeker-facing titles are
`--color-brand-900`; employer- and admin-facing titles inherit `--color-text`. This was
undocumented but shipped **6 of 6** seeker pages and **7 of 7** employer pages, which is
consistency, not drift — it is the same warm-to-workers instinct the product voice carries
elsewhere. Recorded rather than changed.

*History, so this is not re-litigated:* before 2026-08-07 the portals shipped `text-3xl` (30px)
on dashboards and `text-2xl` (24px) on wizards — neither on this ramp, and 24px now collides
with **Metric**. Both were snapped to declared steps rather than adding two more.

**The theme is the authority on what a step *is*.** `src/index.css` wins on any token, the
same way it wins on any hex. `--text-micro` (11/14) and `--text-label` (13/16) are declared
there; this ramp documents them rather than competing with them. Known open discrepancy:
`--text-label` sets 13/16 while Small above is 13/20 — same size, different leading, two
different jobs. Reconcile deliberately, not by editing one of them in passing.

### Marketing surface only (v12, 2026-08-19)

**This ramp does NOT apply to any gated portal.** `CLAUDE.md` §10 keeps two design systems on
purpose; the authority for the public marketing world is `docs/design/v12-DIRECTIVE.md` §2, and
this section exists so the design-system detector recognises those values instead of reading
them as ad-hoc literals. A portal that reaches for Cormorant Garamond has crossed the line the
two-worlds rule draws.

**Display font:** Cormorant Garamond (operator-pinned by the approved comp). Sizes are
`clamp()` throughout, never fixed steps — the landing headline runs from `1.5rem` to `4.6rem`.

**Body ramp — four steps, and only four:**

| Step | Size | Use |
|---|---|---|
| `marketing-micro` | `0.875rem` | chips, feature body |
| `marketing-body` | `0.9375rem` | card copy, links |
| `marketing-intro` | `1.0625rem` | section lead-ins, card headings |
| `marketing-lead` | `1.1875rem` | hero subhead, split-card headings |

The operator's concept HTML carried six values (`0.92 / 0.95 / 1.02 / 1.05 / 1.15 / 1.2rem`),
which is a collection rather than a scale. They were normalised to the four above; the
difference is sub-pixel at these sizes, and the approved comp is a rendered PNG rather than a
type specimen.

### Named Rules

**The One-Family Rule.** Inter is the only typeface in product UI. JetBrains Mono is permitted only for code snippets and schema references. No serif. No display font experiments. No italic-for-emphasis — use weight (400 → 600), not slant.

~~**The Second-Canon Rule.**~~ **Struck 2026-08-25.** It described `src/index.css` loading
Archivo and Bricolage Grotesque for a separate marketing canon, and fenced them out of the
portals. Both faces are gone from the codebase and there is no second canon: the design-system
sync put marketing and the portals on one token set, and `CLAUDE.md` §10 was rewritten to say
so. Nothing to fence.

**The Display Rule.** `--font-display` resolves to **Newsreader**, and it did not until
2026-08-25 — it pointed at Inter, so the product had a display face on the landing page and
none in the app. Newsreader is display **only**: marketing H1/H2, app page titles, empty-state
headlines. Weight 500. **Never under 20px, never a card title, label, table header, chip or
button** — card titles are Inter 600 / 17px on every surface. `tests/display-face-floor.test.ts`
enforces the floor and the weight, because the rule was unenforceable while the token pointed
at Inter and was violated seven times the moment it started applying.

**The Tabular-Numbers Rule.** Numbers in tables, match scores, salary bands, and counters use `font-variant-numeric: tabular-nums`. Variable-width digits in dense data displays look amateur.

**The 70ch Rule.** Body copy never exceeds 70ch measure. Long-form content uses a 65–70ch column even when the container is wider.

**The No-Subtitle Rule.** Do not add subtitles, helper text, or descriptive copy beneath
headings, labels, cards, or settings by default. Prefer one concise, self-explanatory heading
or label. Only add supporting copy when it is necessary to prevent misunderstanding or error,
and **never use it to restate the heading**.

Applies to the **gated portals — admin, employer, seeker**. The public marketing surface is
settled under `docs/design/v11-DIRECTIVE.md` and is out of scope (`CLAUDE.md` §10).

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

The v1 brand leaned on shadows in some components (legacy from the editorial register). v2 strips them out except where state actually changes.

### Shadow Vocabulary
- **shadow-sm** (`0 1px 2px rgba(11, 31, 16, 0.04)`): Rare, subtle lift. Used on cards on hover only.
- **shadow-md** (`0 4px 12px rgba(11, 31, 16, 0.06)`): Modal, dropdown, hovered card with active state.
- **shadow-lg** (`0 12px 32px rgba(11, 31, 16, 0.08)`): Dialog overlay only.

Shadow rgba uses `(11, 31, 16, *)` — the `Text` colour at the `Text` opacity — so shadows tint toward the brand undertone, not pure black.

### Named Rules

**The Flat-By-Default Rule.** Surfaces are flat at rest. A shadow on a default state means the system has fallen back to "make it look more important by lifting it" — diagnose what hierarchy signal is missing instead.

**The Border-Not-Shadow Rule.** Card hierarchy is signalled by `Border` → `Border Strong` transitions on hover, not by shadow appearance. Shadows are reserved for true elevation events (dropdown opens above content, modal lifts above page).

## 5. Components

### Buttons
- **Shape:** 8px radius (`rounded-md`), 40px desktop / 44px mobile height
- **Primary:** `Brand` background, white text. The single CTA per screen.
- **Primary-Dark:** `Brand 900` background, white text. CTA on dark surfaces (auth, hero-on-dark).
- **Secondary:** `Surface` background, `Text` text, `1.5px solid Border Strong` border.
- **Ghost:** transparent background, `Text` text, no border. Tertiary action.
- **Destructive:** `Danger` background, white text. Delete, remove, cancel-application.
- **Link:** transparent background, `Brand` text, underline on hover.
- **Hover:** Primary darkens to `Brand Hover`; Secondary fills with `Surface Hover`; Ghost fills with `Surface 2`.
- **Focus:** 2px `Brand` outline, 2px offset. Never removed.
- **Transitions:** 150ms ease.

### Cards
- **Shape:** 12px radius (`rounded-lg`)
- **Background:** `Surface` (white)
- **Border:** `1px solid Border` default; transitions to `Border Strong` on hover (interactive cards only)
- **Internal Padding:** 20px default, 24px feature cards, 16px compact list rows
- **Shadow Strategy:** None at rest. Hover-only `shadow-sm` for interactive cards.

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

**Accessibility is the one dimension NOT partitioned by canon.** Everywhere else, a design
finding on a public marketing surface is discarded — that world is settled and answers to
`docs/design/v11-DIRECTIVE.md` (`CLAUDE.md` §10). An *accessibility* finding is filed
wherever it is found. A screen reader does not know which design system a page belongs to.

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
- **Shape:** 8px radius (`rounded-md`), 44px height (mobile tap target)
- **Background:** `Surface 2` (subtle inset feel)
- **Border:** `1.5px solid Border` default, `2px solid Brand` on focus
- **Padding:** 0 14px
- **Label:** above the field, never placeholder-as-label
- **Error State:** `1.5px solid Danger` border, error message in `Danger` text below field

### Pills / Badges
- **Shape:** Fully rounded (`rounded-full`), 24px tall, 10px horizontal padding
- **Default:** `Surface 2` background, `Text Muted` text, `12px / 600 / 0.04em` typography
- **Brand:** `Brand 50` background, `Brand 900` text — for selected / active states
- **Semantic variants:** Follow `Success BG / Success`, `Warn BG / Warn`, `Danger BG / Danger`, `Info BG / Info`, `AI BG / AI`

### Pipeline Stage Pills (applicant dashboard only)
| Stage | Background | Text |
|---|---|---|
| New | `Info BG` | `Info` |
| Reviewed | `Surface 2` | `Text Muted` |
| Interviewed | `Brand 50` | `Brand 900` |
| Shortlisted | `Warn BG` | `#92400E` (amber-900, hardcoded) |
| Offered | `Success BG` | `Success` |
| Declined | `Danger BG` | `Danger` |

### Match Score Circles (signature component)
The single most identifying component in the product. Renders on every search result, job card, applicant row, application card.

- **Sizes:** 56px on list rows, 88px on detail pages
- **High (80–100%):** `Brand` ring, `Text` number
- **Mid (60–79%):** `Warn` ring, `Text` number
- **Low (<60%):** `Danger` ring, `Text` number
- **Number typography:** Inter 600, tabular-nums, size scales with circle (~18px on 56, ~32px on 88)

### Navigation (top nav)
- **Default variant:** `Surface` (white) with `1px solid Border` bottom border, 56px tall, sticky top
- **Dark variant** (landing only, optional): `Brand 900` with white text
- **Logo:** Inter 600 "TopFarms" + a 24px geometric leaf mark in `Brand`
- **Nav links:** Inter 500 / 15px / `Text Muted` default, `Text` on hover
- **Active state:** `Text` with a 2px `Brand` underline
- **Primary CTA in nav:** `Button Primary` styling

### Wizard / Onboarding Card (signature pattern)
- **Container:** centred single-column card, 560px max-width, on `Page Background`
- **Top:** linear progress bar — `Border` track, `Brand` fill, 4px tall
- **Progress text:** "Step 3 of 7" in `Text Muted`, Inter 500 / 13px
- **Card:** `Surface` background, 32px padding, 16px radius (`rounded-xl`)
- **Optional right panel** (desktop ≥1024px, 40/60 split): contextual hint card or subtle landscape photograph — never a full-bleed dark colour

### Stripe PaymentForm (constraint-flagged component)
Stripe Elements `appearance.variables` API requires literal hex strings — does not parse CSS custom properties. PaymentForm.tsx therefore carries hex values directly:

```ts
appearance: {
  variables: {
    colorPrimary: '#16A34A',     // Brand
    colorBackground: '#FFFFFF',  // Surface
    borderColor: '#E5E8E2',      // Border
    // active border:
  }
}
```

The 4 hardcoded hex values are unavoidable until Stripe Elements supports CSS variables. Phase 6 of the migration replaces all 4 v1 hex values (lines 83, 84, 93, 97) with these v2 hex values.

## 6. Do's and Don'ts

### Do:
- **Do** use `Brand` (`#16A34A`) as the only accent. One brand green carries every active state, every primary CTA, every link.
- **Do** keep backgrounds near-white (`Page Background` `#FAFBF9`) and surfaces true white (`Surface` `#FFFFFF`). The whisper of green in `Page Background` is the brand making contact with every surface.
- **Do** use Inter at 400 and 600 only. The two-weight ladder is deliberate — no 300 light type, no 800 ultra-bold type.
- **Do** use `font-variant-numeric: tabular-nums` for any number that appears in a table, salary band, match score, or counter.
- **Do** signal hierarchy through borders and spacing, not shadows. Shadows are reserved for state changes.
- **Do** keep tap targets ≥44×44px on mobile. Seeker primary device is mobile.
- **Do** preserve focus rings on every interactive element — 2px `Brand` outline, 2px offset.
- **Do** respect `prefers-reduced-motion: reduce` on every animation.
- **Do** lead with content that's specific to the NZ farm sector — "8/2 roster", "relief milking", "calf-rearing season", real job counts, real testimonials. The chrome is the chrome; the warmth is the content.
- **Do** trust real product screenshots over marketing illustrations. A live filterable job search beats a stylised vector farm scene.
- **Do** ship loading, empty, error and unauthorised states with the component, in the same commit. A follow-up ticket for states is a state that never ships.

### Don't:
- **Don't** use brown. If a surface reads as brown / warm-earth instead of green, a v1 alias is leaking — track it down.
- **Don't** use cream backgrounds. `Page Background` is `#FAFBF9` (near-white with green whisper), not warm cream. Cream is the v1 register and is fully retired.
- **Don't** use Fraunces, DM Sans, Satoshi, Archivo or Bricolage Grotesque — all retired. Inter carries the interface, Newsreader the display line, JetBrains Mono the data and code.
- **Don't** use italics for emphasis in UI. Use weight (400 → 600).
- **Don't** use sepia, rolling-hills-at-sunset gradients, smiling-farmer-with-arms-crossed stock photography, drone-overhead-of-paddock cliches, or any other stock agricultural branding tells.
- **Don't** use glassmorphism, purple-blue gradients, or any other generic B2B SaaS register (Salesforce / Monday / HubSpot direction).
- **Don't** use bounce / elastic / spring easing. Default easing is `cubic-bezier(0.4, 0, 0.2, 1)`.
- **Don't** add shadows to default-state surfaces. Shadows are responses to state, not decoration.
- **Don't** mix `Brand` and `Brand 900` as competing elements in the same surface area.
- **Don't** use `text-soil`, `bg-moss`, `border-fog`, `bg-cream`, `bg-mist`, `text-hay` — every v1 token name is an anti-pattern in v2 code (Phase 0 keeps them as legacy aliases for incremental migration; they are removed in Phase 6).
- **Don't** add a "Layout Principles" or "Motion" or "Responsive Behavior" section to this doc. The six-section spec is fixed; layout/motion guidance lives inline in the relevant sections (Components / Elevation).
- **Don't** "improve" Inter by suggesting Geist, Söhne, Mona Sans, or any other-tech-startup display font. Inter is a deliberate product-register choice, anchored in the Xero/MINDA daily-tool universe — not a default to be optimised away.
- **Don't** "improve" the hex palette by suggesting OKLCH conversions during audit. Hex is the canonical format for this project — Brand Spec §12 is authoritative. OKLCH equivalents may live in agent-internal calculations but never in the codebase.
- **Don't** suggest replacing the single-green palette with a three-or-four-color scheme. "One green means one green" is locked.
- **Don't** treat percentage deltas, rates, or scores as safe to display without their denominator. `100%` on n=2 and `↓100%` on a base of 1 are true and worthless. Below a meaningful base, render the raw figures or nothing.
- **Don't** rely on a client-side role check as the security boundary. If the only thing stopping a seeker reading admin data is a React component, that screen fails this system regardless of how it looks.
