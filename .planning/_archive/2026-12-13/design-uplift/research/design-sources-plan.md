# Design sources: what each is good for, and where it enters the run

**Date:** 2026-12-12. **Mandate:** DECISIONS P4-0, GOAL.md §0b.
**Method:** three read-only subagents fetched each source as text (Firecrawl, `gh api`), budget
8 pages per source, nothing installed or copied. Their findings are **reported**. The orchestrator
verified every repo licence below with `gh api repos/<repo>/license` (results in the table); web
licences are as the subagents read them and are marked *(reported)*.
**Excluded:** Bencho. `component-sources.md` gives no URL and says to ask Harry before searching.

**The rule that governs all of it** (`docs/agents/skill-routing.md`): sources are reference only.
We build from `src/components/ui/` on Radix, reskin to `src/index.css` tokens, and every motion
goes through the Emil skills (`animate`, `emil-design-eng`) against canon D5: `--ease-out`,
under 300ms, no entrance choreography in the portals. No source becomes a dependency.

## Per source

| Source | What it is actually good for (verified by reading) | Licence | Stack / ports to Radix + TW v4? | Verdict |
|---|---|---|---|---|
| **Astryx** (Meta) — astryx.atmeta.com, github.com/meta/astryx | 150+ component design system with per-component states and a11y: Dialog, Text Area, Spinner, Skeleton, Stepper, Selectable Card, Pagination, Segmented Control | **MIT** (verified) | React 19 + StyleX; re-implement, don't adopt | **Consult** — API and states for Dialog, Textarea, Pending, Stepper |
| **Transitions.dev** | 48 CSS/React transitions: modal open/close, menu (origin-aware), toast, tooltip (delay in, instant out), skeleton reveal, error shake, tabs pill, accordion | Custom licence, GitHub `NOASSERTION` (verified); free commercial use, no redistribution *(reported)* | Plain CSS; no dependency | **Consult for** modal, skeleton, error shake, tabs, accordion timing. Many demos exceed 300ms or bounce: keep the structure, swap in our curve |
| **BoardUI** | 105-component dashboard kit: Data Table, chart cards, funnel/stage bars, File Upload states, Sidebar | **MIT** for the free repo (verified); Pro is paid | React 19, TW v4, React Aria, TanStack (would be new deps) | **Consult for** admin tables, employer funnel/stage shapes, upload states |
| **PaneloUI** | Dashboard pages for shadcn: Records Table (saved views, filters, bulk select, CSV), Task Board, Issue Tracker, Sign Up Flow | Free items MIT *(reported, /legal/licence)*; Pro paid | Base UI or Vercel UI SDK, not Radix | **Consult for** admin tables and the applicant pipeline layout |
| **shadcn blocks** (ui.shadcn.com/blocks) | `dashboard-01` (KPI section cards, data table with pagination, rows-per-page, keyboard drag), sidebars, login blocks | **MIT** (shadcn-ui/ui, verified) | Radix + Tailwind: closest to ours | **Consult for** stat-card row and data-table structure (admin, employer) |
| **AffectUI** | AI-agent library, but also Dialog, Spinner, Form Field, Stepper Form, Empty State, Billing and Onboarding screens | Free items: not stated; Pro forbids redistribution *(reported)* | Plain React + own CSS vars | **Consult for** previews only (empty states, billing, stepper). Copy nothing |
| **BeUI** | 243 Motion components: Adaptive Stepper, Morphing Modal, Loader, Toast stack, Timeline; mostly showpieces | **MIT** (starc007/ui-components, verified) | Motion + Tailwind | **Consult for** stepper and loader anatomy only. Spring/bounce clashes with D5 |
| **Beautiful UI** | Agent-UI demos: Filter Table, Records Table, Task Rows (running/failed/done), Approval Card, Loading State | Not stated *(reported)* | Next.js, shadcn registry | **Consult for** status-row and table patterns only; copy nothing |
| **RareUI** | 31 decorative showpieces (OTP input, toast, orbs, gravity letters) | Not stated *(reported)* | Motion | **Skip** |
| **Awwwards** | Gallery of agency/portfolio sites, WebGL and scroll-heavy | n/a (third-party work) | n/a | **Skip** (concept C is already the landing reference) |
| **Inspora** | Curated shots, AI/fintech heavy, sponsor-driven | n/a (shots) | n/a | **Skip** |
| **Uizze** | 800k screenshots of real products; agent SDK paywalled | n/a (screenshots) | n/a | **Consult for** looking up real job-board/applicant flows only, free browse |
| **mengto/skills** | ~200 skill files, mostly WebGL/landing recipes; `no-ai-design-slop` duplicates impeccable | **MIT** (verified) | n/a | **Skip** |
| **aiforui.dev/polish** | A one-page ordering of five Emil skills: break-ui → fix-layout-shift → mobile-native → review-animations → emil-design-eng | n/a (web page) | n/a | **Consult for** the polish order per area |
| **ibelick/skills** | 15 skills; `baseline-ui` (AlertDialog for destructive actions, errors next to the action, never block paste, `h-dvh`, one next action per empty state, a fixed z-index scale), `fixing-accessibility`, `improve-ui` | **MIT** (verified) | n/a | **Consult for** `baseline-ui` rules and `fixing-accessibility` (dialogs, forms). Ignore its "never letter-spacing / never custom easing / ≤200ms", which contradict canon |
| **emilkowalski/skills** | Mostly installed already. New: `fix-layout-shift` (throttled, 390 and 1440), `interrupt-ui` ("never make the user wait for an animation"), `learn-taste` | **MIT** (verified) | n/a | **Consult** `fix-layout-shift`, `interrupt-ui` by reading; `learn-taste` is how corrections become gates |
| **make-interfaces-feel-better** (jakubkrehel) | 19 principles: concentric radius (outer = inner + padding), hit area 44 touch / 40 dense desktop via pseudo-element, icon stroke matched to text weight, image outline, never `transition: all` | **MIT** (verified) | n/a | **Consult for** surfaces, hit areas, icons. Its 0.96 press scale loses to canon's 0.97 |

## Embedded by phase

Each step's handoff cites this file and says which rows it used.

### Shared components (Dialog, Pending, Textarea, form controls)
- **Dialog:** Astryx Dialog (title/description/close anatomy, focus), ibelick `baseline-ui` (destructive confirmations are an alert dialog: no backdrop dismiss, Cancel focused first), `fixing-accessibility` (labelled, focus returns to the trigger). Motion from Transitions.dev modal open/close, cut to our 200ms `--ease-out` scale 0.97→1 + fade, reduced motion a fade only.
- **Pending:** Astryx Spinner/Skeleton for states; Emil `interrupt-ui` and the canon Craft rule (show after 150–300ms, hold 300–500ms). Transitions.dev skeleton reveal for the swap. Reduced motion: an opacity pulse, not a frozen ring.
- **Textarea:** Astryx Text Area (counter, error, describedby). 16px below `md` (R1).
- **Toggle / Checkbox / StepIndicator:** Astryx Stepper and Selectable Card; make-interfaces-feel-better hit-area rule (44px via a pseudo-element, the visual stays small).
- **Skip:** BeUI Morphing Modal, every spring.

### Wave 3 · Onboarding
- **Stepper and step change:** Astryx Stepper (step N of M, current step named on mobile); BeUI Adaptive Stepper for anatomy only.
- **Validation:** Transitions.dev error-state shake as an idea only; ibelick "errors next to the action".
- **Polish order:** aiforui.dev/polish (break-ui → fix-layout-shift → mobile-native).
- **Skip:** AffectUI onboarding screens beyond a glance (AI-product voice).

### Wave 4 · Seeker portal
- **Lists and states:** Emil `fix-layout-shift` for the job and application lists; Beautiful UI Task Rows for status-row clarity.
- **Empty states:** AffectUI Empty State preview; ibelick "one clear next action".
- **Surfaces:** make-interfaces-feel-better concentric radius on cards.
- **Uizze:** free browse of real job-board application trackers, for comparison only.

### Wave 5 · Employer portal
- **Dashboard:** shadcn `dashboard-01` section cards (KPI row), BoardUI funnel/stage bars for the applicant pipeline, PaneloUI Task Board for the pipeline layout.
- **Billing and fees:** AffectUI Billing preview (layout only). "+ GST" per canon.
- **Uploads:** BoardUI File Upload states.

### Wave 6 · Admin portal
- **Tables:** PaneloUI Records Table (filters, saved views, bulk select), shadcn data-table (pagination, rows-per-page), BoardUI Data Table. Hit areas from make-interfaces-feel-better (40px dense desktop, 44 touch).
- **Drawers:** Transitions.dev drawer timing under 300ms.
- **Skip:** any virtualisation library (new dependency, hard stop).

### Wave 7 · Email
- No source here covers email. Use `research/email-font-fallback.md` and canon only. **Skip all.**

### Phase 4 · Consistency and close
- **Audit:** impeccable `audit` over the whole app; ibelick `improve-ui`'s evidence-first discipline (every finding has a `file:line`).
- **Polish loop:** aiforui.dev/polish order; Emil `learn-taste` to turn the run's corrections into gates.
- **Landing re-pass:** concept C stays the reference; Awwwards skipped.
