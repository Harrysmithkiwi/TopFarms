# Machina workflow → TopFarms: what to take, and how to embed it

**Input:** `docs/design/design-reference/machinas-design-engineering-workflow/`: the transcription and all five images, read 2026-12-11.
**Status:** proposal only. Nothing has been installed, and no canon file has changed. Rulings needed from Harry are listed in §4.
**Verification of the post's sources:** §5. Where a claim was not confirmed, this file says so.

## 1. Verdict

Most of Machina's four phases are **already in the TopFarms harness**: impeccable, taste-skill, Emil's set, web-design-guidelines and break-ui. The canon is also already locked as one `DESIGN.md` contract, enforced by gates.

The real gains are in **phase 4**: a committed browser "states hub", plus a handful of deterministic polish rules we do not yet enforce.

Phases 1 and 2 (steal the visual DNA, block vaults) mostly do not fit. The direction is decided (concept C, v3.0), and a second component source would break "one system". Treat them as reference for one open decision only: the Wave 2 landing direction.

Measured in `src/` today (grep, 2026-12-11):

| Rule from the post | Count now | Gap |
|---|---|---|
| Never `transition: all` (`make-interfaces-feel-better` #14) | **32** `transition-all` | not gated |
| Spinner show-delay 150–300ms, minimum visible 300–500ms | **31** `animate-spin`, none delayed | no primitive, flicker on fast loads |
| Inputs ≥16px on phones (no iOS focus zoom) | Input and Select are **15px** (`Input.tsx:30`, `Select.tsx:71`) | iOS zooms the page on every focus. Not yet confirmed on a device |
| `touch-action: manipulation`, `overscroll-behavior: contain` | **0** | not set |
| Tabular numbers | 18 sites | no rule; W5-dashboard-22 prints `1284` |
| Text wrap: balance headings, pretty body | 5 sites | no rule |

## 2. Sort: have, adopt, reference only, or reject

| Item (post phase) | Verdict | How it embeds | Why |
|---|---|---|---|
| inspora.design, uizze.com (1) | **Reference only** | Use only for the Wave 2 landing-direction pick, filed with Take/Avoid in `docs/design/design-reference/` | The direction is locked. A new anchor would reopen it |
| `extract-taste` (ibelick, 1) | **Reference only, one use** | Run on concept C plus the operator's 2–3 landing anchors, so Wave 2 has a reference canvas. Prototypes stay in `design-lab/`, uncommitted | It is the right tool for the one open visual decision. On anything else it is noise |
| `create-design-md` (ibelick, 1) | **Reject** | none | `docs/DESIGN.md` plus `Brand_and_Design.md` are already the contract, and the authority chain is fixed (CLAUDE.md §10). A generated second DESIGN.md would compete with it |
| `component-canvas` (ibelick, 1) | **Adopt** as the builder for U6 | Dev-only token and component sheet | It renders the contract as real UI that agents can match |
| shadcn/ui, beautifului, beui, rareui, affectui (2) | **Reject as a source** | none | Own primitives, one system. "Edit real code, don't invent blind" already holds: waves port from concept C in `design-lab/` |
| paneloui.com (2) | **Reference only** | Wave 5 and 6 KPI and table patterns: tabular numbers, delta pill, hairline grid | Pattern study, not code import |
| transitions.dev (2) | **Reference only** | Check its tokens against the one motion canon (`--ease-out`, under 300ms, press 0.97). The canon wins | The canon already defines motion |
| taste-skill, impeccable, Emil's set, web-interface-guidelines (3) | **Have** | Already in the HANDOVER skill harness | none |
| `make-interfaces-feel-better` (Krehel, 3) | **Adopt** as a review pass | One pass per wave after break-ui, read via `ui-skills` (no install). Its deterministic rules become U2 and U5 | It covers 19 craft rules; we gate none of them |
| Hard ban list (3) | **Adopt, filtered** | CLAUDE.md §10 non-negotiables, see U7 | Several items conflict with canon or are already covered |
| aiforui.dev/polish 5-skill loop (4) | **Have**; make the order explicit | Per-wave order in HANDOVER: break-ui → layout-shift and flicker check → mobile-native → review-animations → `emil-design-eng` | We have the skills but no fixed order |
| "Screenshot every state" hub (4) | **Adopt**: the biggest gain | U1 `npm run design:states` | Done twice this session as throwaway scripts |

## 3. Uplifts, ranked by value and cost

**U1. `npm run design:states`: the states hub (adopt; build before Wave 2).**
- **What it is:** a committed Playwright script that runs against a production build (`PORT=4173 npm start`, Chrome channel).
  - It reads a per-wave route manifest, `waves/wave-N/states.json`.
  - For each route it covers: {default, empty, worst-case text, loading, error, signed-out redirect} × {1440, 390} × {motion, reduced}.
- **Assertions:**
  - no page errors
  - every Tab stop paints an `outline`, not a box-shadow
  - the ring colour is right per ground
  - h1 and the first field sit above the fold at 390
  - reduced motion swaps rise for fade
  - no banned copy (NZ positioning, near-miss action labels)
  - no layout shift after first paint (PerformanceObserver CLS = 0)
- **Output:** writes `audit/shots/wave-N/after/` and `check-log.json`, and exits non-zero on any failure.
- **Why first:** it is the Wave 1 capture script and QA probe generalised, and it turns phase 4 into a gate rather than a habit.
- **Empty, loading and error states:** come from route interception (`page.route` on Supabase REST), not prod writes.

**U2. Extend `design-gate` with deterministic craft rules (adopt; ratchet like the hex pin).**
- `transition-all`: pin at 32, falls each wave (this is also a perf and jank rule).
- `animate-spin` outside the U3 primitive: pin at 31.
- `outline-none` within N lines of `focus-visible:`: hard fail (Tailwind v4 trap; already a memory, but not yet a gate).
- Watch each rule go red on a plant before trusting it (memory: a gate you haven't watched fail isn't a gate).

**U3. `<Pending>` anti-flicker primitive (adopt; DESIGN.md §5 states).**
- One component or hook: show after 200ms, then hold for at least 400ms. Reduced motion gets a static glyph that fades rather than freezes, which closes W1-reset-03's second half.
- Replace the 31 spinners as each wave ports its screens; the U2 pin tracks progress.

**U4. Mobile-native baseline (adopt; needs ruling R1).**
- `index.css` base: `touch-action: manipulation` on `a, button, input, select, textarea, label`.
- `overscroll-behavior: contain` on dialogs, drawers and sheets.
- Inputs and Select at 16px below `md` (R1).
- Confirm the zoom in the iOS Simulator before and after; it is not yet measured.

**U5. Craft rules into canon (adopt; ruling R2).**
- Add a short "Craft" section to `Brand_and_Design.md`:
  - **Concentric radius:** outer = inner + padding. This maps onto 8/12/16: a 16 card with 8 padding holds 8 children.
  - Tabular numbers on every figure.
  - `text-balance` on headings and `text-pretty` on body.
  - Icon stroke matched to text weight.
  - Shadows elevate and borders structure (already true of the elevation model).
- impeccable and the U2 gate then judge against it.

**U6. Living token sheet (adopt; low cost).**
- A dev-only route, excluded from the prod build, rendering the `@theme` tokens from `src/index.css`:
  - the colour roles with their contrast pairs
  - the type ramp
  - radius and elevation
  - Button, Input and RoleDoors in every state
- `component-canvas` can build it. Agents match against real UI rather than prose, and it shows token drift at a glance.

**U7. Ban list, filtered (adopt; ruling R3).**
- **Adopt** into CLAUDE.md §10:
  - fake names and testimonials (already in HANDOVER)
  - fake hero dashboards
  - emoji in UI copy
  - glowing text
  - purple or AI gradients
  - three identical feature cards
  - pulse dots
  - walls of text
  - decorative "01 /" section numbering
- **Already covered:**
  - mixing serif and sans (Satoshi only)
  - invented statistics (HANDOVER)
- **Conflicts that need a ruling:**
  - **"Eyebrow text":** the auth door's role line ("I'm looking for work") is a kicker above the promise. Keep it, since it names the door, or cut it?
  - **"Lucide icon spam":** we use Lucide. Adapt the rule to "an icon only where it carries meaning", not a ban.

**U8. Fixed per-wave loop (adopt; HANDOVER Phase 3 edit).**
1. impeccable critique
2. port (poteto-agent per ticket)
3. `design:states` (U1)
4. break-ui
5. `make-interfaces-feel-better` pass
6. mobile-native
7. review-animations (operator)
8. two-axis code review
9. gstack-qa-only
10. verification-before-completion
11. commit

This is the polish loop in the post, mapped onto what we already run.

## 4. Rulings needed (Harry)

- **R1.** Inputs at 16px below `md`, though 16 is off the type ramp. Alternatives: accept iOS zoom, or move the body step from 15 to 16 everywhere.
- **R2.** Add a "Craft" section (U5) to `Brand_and_Design.md` v3.0, as a canon change.
- **R3.** The two ban-list conflicts: the auth door's kicker line, and Lucide.
- **R4.** Whether to run `extract-taste` for the Wave 2 landing direction, and on which 2–3 anchors.
- **R5.** Order: U1 and U2 before Wave 2 (recommended), or fold them into Wave 2.

## 5. Source verification (fetched 2026-12-11; C = seen on page or repo, U = not seen)

| Resource | Status | Notes |
|---|---|---|
| inspora.design | C | Free curated inspiration; a "Pro" slot exists |
| uizze.com | C | **Paid**: $36/quarter, $85/year, $199 lifetime |
| ibelick/skills | C | MIT, 14 skills, including extract-taste, create-design-md and component-canvas. **Already served by `mcp__ui-skills`**, so nothing needs installing |
| shadcn/ui | C | Not adopted (§2) |
| beautifului.dev, beui.dev | C | AI-chat primitives, and animated components installed via the shadcn CLI |
| rareui.com | U | Behind a bot checkpoint (429); not bypassed |
| paneloui.com | C | 45 components on Base UI; free tier, Pro $129 one-off |
| affectui.com | C | 297 single-file components plus an MCP; 75 MIT, Pro $249 |
| transitions.dev | C | 48+ transitions plus a motion skill. Its skills are on ui-skills (`jakubantalik/transitions-*`) |
| taste-skill | C | MIT. Already installed (`taste-skill:*`) |
| impeccable | C | Apache-2.0. "62 rules", `detect` and `live` are confirmed. "24 commands" includes a deprecated alias. **Paid tiers exist** ($20/month Pro), which the post does not mention. Live-mode Apply runs the repo's optional `impeccable:manual-edit-validate` script, so check `package.json` before enabling it |
| emilkowalski/skills, aiforui.dev/polish | C | MIT. The loop is `break-ui` → `fix-layout-shift` → `mobile-native` → `review-animations` → `emil-design-eng`. **`fix-layout-shift` is not installed here.** `review-animations` is operator-typed. The page also sells a course |
| make-interfaces-feel-better | C | MIT, 19 principles. Served by `mcp__ui-skills` |
| web-interface-guidelines | C | MIT. The review skill installs from `vercel-labs/agent-skills` (already installed as `web-design-guidelines`) |
| @hewarsaber ban list | U | The account exists; no public copy of the list was found. U7 uses the post's own 14 items |

**Install delta to reach the full post: one skill.** That skill is Emil's `fix-layout-shift`, or `ibelick/fixing-motion-performance` from ui-skills as a read-only reference. Everything else is installed or served by ui-skills already.
