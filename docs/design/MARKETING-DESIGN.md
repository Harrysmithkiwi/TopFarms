# MARKETING-DESIGN.md — TopFarms public marketing surface (v14)

> **v3.0, 2026-12-09.** Concept C replaced this file's material: Satoshi only, cream
> ground, straw on the seeker side, the door radius. Where §2, §3, §4 or §9 below name
> Newsreader, Inter, `paper`, `fern-*` or `#0B1F10`, they describe the pre-v3.0 surface and
> are rewritten when Phase 3 ports the marketing pages (Wave 2). §10 is current.
>
> **Demoted from canon to guide, 2026-08-25.** This file no longer owns colour, type, radius,
> elevation or motion values — **`docs/_canonical/Brand_and_Design.md`** (v3.0) does, for every surface.
> What stays here is what is genuinely marketing-specific: layout, section rhythm, hero
> composition, voice, and the one-label-per-intent rule.
>
> The `fern-*` / `bark` / `sage` / `paper` / `rule` token names are **aliases** of the portal
> tokens, not a second palette — `fern-900` *is* `#14532D`, `bark` *is* `#0B1F10`. The v14
> change on 2026-08-24 already made marketing and portal the same material; the sync finishes
> the job by collapsing the names. Do not add a marketing-only colour.

Adopted 2026-08-24 from the operator's comp `design-reference/Landing pages /TopFarms
landing page final draft.png`. Supersedes `v12-DIRECTIVE.md` as the marketing canon.
Format follows the design.md convention (awesome-design-md): one file an agent can read
and restyle from without opening Figma.

**The one big decision:** the marketing surface now uses the PORTAL material — the same
green family around `#16A34A`, the same Inter body, the same near-white canvas as
`docs/DESIGN.md`. There are no longer two design worlds. A farmer sees one product before
and after signing in, and the hero can preview the real product in its own tokens.

Scope: `Home`, `ForEmployers`, `Pricing`, `legal/`, `src/components/landing/`,
`src/components/shell/`. Portals stay owned by `docs/DESIGN.md` (which this now agrees
with). All tokens live in `src/index.css` under "v14 marketing world" — components never
hardcode a hex.

---

## 1. Visual theme & atmosphere

Clean, light, product-forward SaaS with a rural warmth. Calm and trustworthy over clever:
the audience is farmers and farm workers, not design-conscious SaaS buyers. Generous
white space, hairline borders instead of heavy shadows, one green used with intent.

**NO ILLUSTRATION. This is a hard rule, not a preference.** The hand-drawn pastoral SVGs
were rejected by the operator twice (2026-08-20 and 2026-08-24) and regenerated the second
time only because the component file still existed. `PastoralScene.tsx` is deleted and
`tests/marketing-v12-port.test.tsx` fails if it returns. Where the comp shows
**photography** (hero ground, closing band) and none exists, ship a clean ground and raise
the gap as a question — never an invented substitute. Where the comp shows **product UI**
(the two split cards), render the real product UI small, in real tokens.

Dials (taste-skill): VARIANCE 5 · MOTION 3 · DENSITY 4. Trust-first audience overrides
the landing default; the comp is symmetric and quiet on purpose.

## 2. Color palette & roles

**The `fern` / `bark` / `sage` / `paper` / `rule` names were retired on 2026-08-25.** They were
never a second palette — every one of them already held the portal's hex under a different
name, which is how a reader ends up believing there are two design systems. The marketing
surface uses the platform tokens, and this table is now a translation for anyone reading an
older commit.

| Was | Now | Hex | Role |
|---|---|---|---|
| `paper` | `surface-2` | `#F3F5F0` | page canvas · **was `#F7F8F6`, a 1% duplicate, retired** |
| `linen` | `surface` | `#FFFFFF` | raised band / card surface |
| `rule` | `border` | `#E5E8E2` | every border |
| `bark` | `text` | `#0B1F10` | primary text |
| `sage` | `text-muted` | `#5B6B5F` | secondary text (5.19:1 on the canvas) |
| `fern-600` | `brand-accent` | `#16A34A` | icons, focus rings, decorative fills. **Never text** (3.30:1 with white) |
| `fern-700` | `brand` | `#15803D` | button fill (white on it 5.02:1) and every green word |
| `fern-800` | `brand-900` | `#14532D` | hover — **was `#166534`; white-on-hover moved 7.13:1 → 9.11:1** |
| `fern-900` | `brand-900` | `#14532D` | display headings (8.78:1 on the canvas) |
| `fern-100` | `brand-50` | `#E8F5EC` | green tint: chips, eyebrow pill, icon plates |
| `fern-50` | `brand-50` | `#E8F5EC` | **was `#F1F8F3`, a duplicate of the tint, retired** |

One accent, locked site-wide. `docs/_canonical/Brand_and_Design.md` is the authority for
every value here; `src/index.css` is the live implementation and wins on any hex.

## 3. Typography rules

- **Display**: Newsreader (`font-serif`), weight 500, `tracking-[-0.01em]`, `fern-900`.
  Hero h1 `clamp(2.4rem, 4.2vw, 3.25rem)`; section h2 `clamp(1.8rem, 3.4vw, 2.4rem)`.
  Italic same-family for emphasis (the hero's second line, in `sage`). Newsreader ships
  old-style figures: add `lining-nums` wherever a numeral must be unambiguous (legal
  clause numbers already do).
- **Body**: Inter (`font-body`), 15–18px, `sage` for supporting copy, `bark` for primary.
- Never mix a foreign family for emphasis. Headlines ≤ 2 lines at desktop, subtext ≤ 20
  words.

## 4. Component stylings

- **Btn** (`V12Kit.tsx`, the one action component): pill, 1px border.
  primary = `fern-700` fill/white text, hover `fern-800`; outline = white fill,
  `rule` border, `bark` text; onScene = solid white (for buttons over illustration —
  transparent outlines over art are unmeasurable and banned). Trailing arrow on all.
- **Product previews**: the hero's job-board preview and the two split-card dashboards are
  real UI at small scale, never a pasted screenshot and never an illustration. Rows are
  invented but NZ-plausible; never a real farm or a real lead. Whole preview `aria-hidden`.
- **Cards**: white, `rounded-2xl`, `border-rule`, shadow tinted to brand ink
  (`rgba(11,31,16,…)` ≤ 0.07) — never pure-black shadows.
- **Chips/tags**: `rounded-full`, `fern-100` + `fern-800` text for brand chips; `paper` +
  `rule` border + `sage` for neutral meta.
- **Nav**: ONE bar, ≤ 72px, `paper` bg, border-b. Logo left (leaf + wordmark, green
  full stop), links center-left, right side = "Sign in" (quiet link) + "Post a job"
  (the page's one green action). No audience toggle. Authed states keep the role links
  and avatar menu verbatim.
- **Footer**: brand column + For job seekers / For employers / Company. Only registered
  routes — the seeker signup lives here.

## 5. Layout principles

- Container `max-w-[1120px]` (sections) / `1200px` (shell), `w-[92%]`.
- Section rhythm `py-16` → `py-24`. Hero top padding ≤ `pt-16`.
- Hero: split 5/7 — copy left, product preview right. Preview collapses under the copy
  below `lg`; its filter rail hides below `md`.
- One eyebrow per page (the hero's). Section headings stand alone.
- 12-col grid, `gap-6`; explicit single-column collapse below 768.

## 6. Depth & elevation

Three layers only: canvas (`paper`) → surface (white + `rule` border) → floating (white +
border + one tinted shadow). Nothing floats above that except the avatar menu. No
glassmorphism, no glows.

## 7. Do's and don'ts

- DO use word match-chips ("Strong match") — a numeric score is never shown publicly
  (directive 1.4, carried forward; the admin-gate ruling "score is a word" binds).
- DO keep every link a real route (dead-link gate). "Resources"/"About" from the comp
  have no route and are not rendered.
- DO keep ONE label per intent sitewide: seeker action = **"Find work"** (→ `/jobs`),
  employer action = **"Post a job"** (→ `/signup?role=employer`), seeker signup =
  **"Create a profile"** (→ `/signup?role=seeker`). "Hire staff", "Browse jobs" and
  "Join TopFarms" are retired labels.
- DON'T show fake counters, fake window chrome (macOS dots), version labels, or
  invented precision anywhere.
- DON'T put real lead/farm names in illustrative previews — invented NZ-plausible only.
- DON'T reintroduce em dashes in marketing copy (legal text is exempt, 1.17b).
- DON'T restyle marketing with a green other than this family, and never `fern-600`
  under small text.

## 8. Responsive behavior

Breakpoints: Tailwind defaults. 44px minimum touch targets (`min-h-11`). Nav links wrap
to a scrollable second row with an edge fade below `md`. Every multi-column section
declares its own mobile collapse. Verified at 1440 / 768 / 390 via Playwright CLI on
2026-08-24.

## 9. Agent prompt guide

"Restyle X to match the TopFarms marketing surface" means: `paper` canvas, white cards
with `rule` hairlines, Newsreader `fern-900` display with one italic accent, Inter body
in `sage`/`bark`, pill buttons filled `fern-700`, chips in `fern-100`, one eyebrow
maximum, labels "Find work" / "Post a job" only. Contrast pairs are pre-measured in
`src/index.css` — reuse them rather than inventing new pairs.

Carried forward from v11/v12 (still binding): §1.3 mechanic underplayed in marketing,
§1.4 no worker-facing numeric scores, §1.5 never disparage applicants, 1.15 honest
empty states, 1.17b legal em-dash exemption. The four required states (loading, empty,
error, unauthorised) apply to anything that fetches — `V12Roles` is the reference.

## 10. Motion — one authored moment (v3.0)

Brand_and_Design.md v3.0 §Motion owns the values; this is how the marketing and auth pages
spend them.

- **One authored moment per page: the hero rise.** H1, lede, then the two role doors rise
  10px and fade in on `--ease-out`, 480ms, staggered roughly 0 / 50 / 120 / 180ms. It is the
  only entrance on the page. Nothing else animates on load or on scroll.
- **Everything after that is feedback, under 300ms:** press `scale(0.97)` at 100–160ms,
  hover colour 160ms, the mobile menu 150–250ms.
- **Reduced motion:** the rise becomes a 200ms opacity fade; no transforms.
- **The portals have no entrance choreography.** The hero rise belongs to the marketing
  and auth pages only.

Reference implementation: `design-lab/src/ConceptC.tsx` and `concept-c.css` (the `v9`
motion pass).
