# TopFarms — Brand & Design System (Canonical)

> **Status:** CANONICAL · **Version:** v3.0 · **Adopted:** 2026-12-09 (design uplift, Phase 1)
> **Authoritative live source:** `src/index.css` (Tailwind v4 `@theme` tokens — wins on any hex/value).
> **Token file:** `docs/_canonical/topfarms-tokens.css` — the `@theme` declarations, copied; `tests/canonical-tokens.test.ts` fails if they differ.
> **Decisions behind it:** `.planning/design-uplift/DECISIONS.md` (D1–D6, D2a). Source of the values: concept C, `~/dev/topfarms-design-lab/src/concept-c.css` (outside the repo since 2026-12-13).
> **Supersedes:** `docs/_superseded/2026-12-09/Brand_and_Design-v2.1.md` (v2.1, 2026-08-25), which itself superseded v2.0 and `v12-DIRECTIVE.md`.
> **Supersedes (archived):** `_archive/2026-06-20/docs/design-system.md` — retired v1 brand (soil/moss earth-tones + Fraunces/DM Sans). Do not use it.

---

## What changed in v3.0

Concept C ("gate and board, in motion") is the whole system: marketing, auth, seeker,
employer, admin and email (D1). There is still one design system; v3.0 changes its material.

1. **Satoshi is the only typeface.** Newsreader and Inter are retired (D2). It is self-hosted, fetched from Fontshare at build time and never committed (D2a).
2. **Cream `#FAF8F1` is the ground on every surface**, with ink `#12241A` and ink-2 `#3F4C44` as the text pair. Cards and inputs stay white on it (D4). **One exception:** full-width marketing bands (Home, For employers) may be white (P5).
3. **Straw is a second hue — a fill, on the seeker side only** (D3). Green stays the one action colour.
4. **The radius scale is five steps:** `8 / 12 / 16 / door / pill`. `door` is legal only on role doors and marketing/auth panels (D4).
5. **There is one motion canon** (D5).

The green ramp, the semantic pairs, elevation, the badge families and the
`-text-on-bg` naming are unchanged from v2.1.

**Naming.** Concept C's names map onto the existing tokens, so no call site is renamed:
ground → `--color-bg`, ink → `--color-text`, ink-2 → `--color-text-muted`. Its `rule`
becomes `--color-divider` and its `on-green` becomes `--color-text-on-dark`, because
`rule` and `ink` are retired token names. The semantic pairs keep the `-text-on-bg` suffix:
it names the one surface a value is legal on, and `scripts/contrast.mjs` gates the pairs by
that name.

## North star

"The Farm Office" — confident, grounded, clear. One green for action, straw for the worker's side, no brown.

## The rules

- **One action green:** one green *hue*, in four tonal steps, carries every action. No lime, no teal.
- **Straw, fill only:** `#F0D679` is the one other hue. It is a fill for the work/seeker side: role doors, the selected role in sign-up, seeker highlight panels. Never on Find work or Post a job. Never text on a light ground. Gated by `npm run design-gate`.
- **No-Brown:** the v1 soil/moss/fern/meadow/hay palette and the v13 sand tones stay **retired**. The v3.0 cream ground is one value, `#FAF8F1`, not a return of the sand family.
- **Tinted-Neutral:** shadows are tinted `#0B1F10`, never black.
- **No stray hex:** every hex literal outside `src/index.css` is a bug. The sanctioned exceptions are named in `scripts/design-gate.mjs`.

## Colour tokens (v3.0)

Ratios are computed by `scripts/contrast.mjs` (`docs/design/contrast.md`), not quoted.

### Ground & neutrals

| Token | Hex | Use |
|---|---|---|
| `--color-bg` | `#FAF8F1` | cream ground, every surface |
| `--color-surface` | `#FFFFFF` | cards, panels, sheets, popovers, inputs |
| `--color-surface-2` | `#F3F5F0` | table headers, meta chips (inputs are white, D4) |
| `--color-border` | `#E5E8E2` | 1px borders, and the input edge |
| `--color-border-strong` | `#D0D5CC` | hover borders on interactive surfaces |
| `--color-divider` | `#DFDCCF` | dividers only, **never an input boundary** · 1.29:1 on cream |
| `--color-text` | `#12241A` | ink: body and UI text · 15.28:1 on cream |
| `--color-text-muted` | `#3F4C44` | ink-2: secondary copy, captions · 8.49:1 on cream |
| `--color-text-subtle` | `#5C6A60` | placeholders and disabled by intent · 5.36:1 on cream |
| `--color-text-on-dark` | `#D6E7DC` | body copy on the deep green and ink panels · 7.08:1 on `#14532D` |

### Green ramp — unchanged

| Token | Hex | Use |
|---|---|---|
| `--color-brand-900` | `#14532D` | display bands, dark panels, primary:hover |
| `--color-brand` / `--color-brand-hover` | `#15803D` | primary button fill, links, any green text · 4.72:1 on cream |
| `--color-brand-accent` | `#16A34A` | icons, focus rings, logo, decorative fills · **non-text only** |
| `--color-brand-50` | `#E8F5EC` | selected states, success pills, subtle brand fills |

### Straw — fill only, seeker side

| Token | Hex | Use |
|---|---|---|
| `--color-straw` | `#F0D679` | role doors, the selected role in sign-up, seeker highlight panels |
| `--color-straw-2` | `#F7E9B4` | straw's hover and selected tint |

- **Text on straw:** ink (11.29:1) or `#14532D` (6.33:1). Never `#15803D` (3.49:1).
- **Straw as text:** only on `#14532D` (6.33:1). On cream it is 1.35:1, so it is banned there.
- **Focus on straw is an ink ring.** `#16A34A` measures 2.29:1 on straw, under the 3:1 non-text floor.

### Semantic — fill plus its AA-safe text pair (unchanged)

| Role | Fill `--color-*` | Background `--color-*-bg` | Text `--color-*-text-on-bg` | Ratio |
|---|---|---|---|---|
| success | `#16A34A` | `#E8F5EC` | `#166534` | 6.35:1 |
| warn | `#F59E0B` | `#FEF3C7` | `#92400E` | 6.37:1 |
| danger | `#DC2626` | `#FEE2E2` | `#991B1B` | 6.80:1 |
| info | `#0EA5E9` | `#E0F2FE` | `#075985` | 6.59:1 |
| ai | `#8B5CF6` | `#F5F3FF` | `#5B21B6` | 8.19:1 |

Never set the lighter fill value as text on its own background.


## Typography

**Satoshi, one family.** It has tabular figures and every Māori macron.

- **900** — display only: marketing H1/H2, app page titles, empty-state headlines. **Never under 28px.** Tracking −0.03em.
- **700** — buttons and card titles.
- **500** — labels.
- **400** — body. Tracking 0.
- **Mono** — the system monospace stack, for IDs and code only; no monospace face is loaded. Numbers that line up use Satoshi with `tabular-nums`.
- **Retired:** Newsreader, Inter, JetBrains Mono, Archivo, Fraunces, DM Sans.

`tests/display-face-floor.test.ts` holds the 28px floor and the 900 weight. The 32
`font-display` call sites predate v3.0. The ones under 28px or off 900 are pinned as a
ratchet that Phase 3 lowers to zero.

| Style | Weight | Size / line | Tracking |
|---|---|---|---|
| Display XL | 900 | `clamp(36px, 1rem + 3.9vw, 72px)` / 1.0 | −0.03em |
| Display L | 900 | `clamp(30px, 3.6vw, 52px)` / 1.02 | −0.03em |
| Display M | 900 | 28 / 31 | −0.03em |
| Card title | 700 | 17 / 23 | 0 |
| Body L | 400 | 18 / 27 | 0 |
| Body | 400 | 16 / 24 | 0 |
| Body S | 400, ink-2 | 14 / 21 | 0 |
| Label | 500 | 14 / 17 | 0 |
| Data | 400, `tabular-nums` | 13 / 20 | 0 |

## Layout & shape

- **Spacing:** 4-pt grid — `4 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 48 · 64 · 80 · 96`.
- **Container:** 1280 max, 24 gutter, 12 columns, 20px page padding under 720.
- **Section rhythm:** 96 on marketing, 64 in app views, 48 on mobile.
- **Radius — five steps, nothing else:** `8` inputs and in-card chips · `12` cards and callouts · `16` large panels and modals · `door` = `clamp(20px, 2.4vw, 32px)`, **role doors and marketing/auth panels only** · `pill` buttons, badges, chips. The portals never use `door`. Held by `tests/radius-scale.test.ts`.
- **Elevation — four levels, all tinted `#0B1F10`:** flat (1px border, no shadow — the default) · raised `0 1px 2px /.04` · floating `0 10px 34px /.05` · overlay `0 20px 50px /.10`. Tailwind's own `shadow-*` are redefined in `@theme`, so none of them is black.
- **Accessibility:** WCAG AA. 44×44 minimum touch targets. Focus is a 2px `#15803D` ring at 2px offset; on straw and on the deep green it is ink and white respectively.

## Motion

- **Curve:** `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`. It replaces Tailwind's own `ease-out`.
- **One authored moment per marketing/auth page:** the hero rise, 480ms, staggered.
- **Everything else under 300ms:**
  - press 100–160ms, `scale(0.97)` on `:active`
  - menus 150–250ms
  - modals ≤500ms
  - toasts: Sonner's default
- **No entrance choreography in the portals.**
- **Reduced motion:** no transforms, 200ms opacity fades.

## Components

- **Buttons** — all pill, 700 weight. `lg` 54px · `md` 44px · `sm` 36px. Primary is `#15803D`, hover `#14532D`, with the press scale above. Secondary is white on a `#E5E8E2` border. Tertiary is `#15803D` text. Find work and Post a job are always green, never straw. `sm` keeps a 44px height below `md` (touch). A button doing work takes `pending`: it disables, says so (`aria-busy`) and keeps its label, so it never changes width.
- **Dialog and Sheet** (`src/components/ui/Dialog.tsx`) — the only overlays. Ink scrim at 40%, white panel, radius 16, overlay elevation. Dialog enters in 200ms (scale 0.97 → 1 with a fade) and leaves in 150ms; Sheet slides in 240ms. Reduced motion is a fade. Irreversible actions (archive, delete) use the destructive tone: an alert dialog with no outside-click dismiss and no corner close.
- **Pending** (`src/components/ui/Pending.tsx`) — the only spinner. It appears after 200ms and, once shown, stays at least 400ms, so fast work shows nothing and a quick save never looks like a glitch. It always has a polite status message. Under reduced motion it pulses rather than freezing. A page's first load still prefers a skeleton.
- **Textarea** — Input's contract (label above, error or helper linked) plus a linked "n / max" counter that turns amber past 90%.
- **Toggle** — a 44×24 track. Off is an outlined track with a dark thumb, so the state reads on white and cream; on is green with a white thumb. The hit area is 44px tall.
- **Checkbox** — a 22px rounded square (radius 8), never a circle, with a 44px hit area.
- **Step indicator** — an ordered list with `aria-current="step"`. Done is green with a tick; current is white with a 2px green ring; future is white with a strong border. Below `sm` a "Step 3 of 8 · Accommodation" line names the place in words.
- **Inputs** — 46px, 8px radius, white fill on `#E5E8E2`. Never edged with the divider.
- **Badges — two families only.** *Status pills* carry a semantic tint and its AA-safe text pair. *Meta chips* are `#F3F5F0` on `#3F4C44`. Job attributes are facts, not signals.
- **Selected state** — `#E8F5EC` fill with a `#16A34A` border. On the seeker side, the selected role in sign-up is `#F7E9B4` with an ink border. Amber `#FEF3C7` is never a selected state.

## Craft

The small rules that separate built from assembled (P3-3 R2, extended P4-1). Each one that can be checked is held by a test.

- **Concentric radius:** a nested corner is the outer radius minus the padding. A 16 panel with 8 of padding holds 8 corners.
- **Spinner timing:** show after 150–300ms (we use 200), hold 300–500ms once shown (we use 400). `animate-spin` is banned; Pending owns it (`tests/shared-primitives-ratchet.test.ts`).
- **No `transition-all`:** name the properties (`tests/craft-ratchet.test.ts`).
- **Tabular numbers** on every figure that lines up.
- **44px hit area on touch.** A smaller control keeps its look and grows its hit area with a pseudo-element.
- **One overlay system:** every modal through Dialog, every multi-line field through Textarea (ratchet as above).
- **Ellipsis is one character** ("Saving…"), never three dots.

## Logo

A single stroked leaf in `--color-brand-accent` and the wordmark `TopFarms` in Satoshi 700, title case, followed by a full stop in `--color-brand-accent`. The design reference specifies a different mark from the header's generic leaf; that is raised in Phase 2, Wave 2.

## Imagery

Concept C's role doors carry photographs, so photography now enters the product, on the doors only. Before Wave 2 ports the doors, their spec is owed: source, licence, crop and alt text. No other surface uses photography. Stock agricultural clichés stay banned (`docs/PRODUCT.md`).

## Voice

Confident, grounded, clear. Verb-first CTAs.

**Taste rules** (approved by Harry 2026-12-12, DECISIONS P5; each comes from his own words):

1. "Find work" and "Post a job" are the only labels for those intents, on every surface: CTAs, nav, emails, prose. *Held by `tests/craft-ratchet.test.ts`.*
2. Copy says "matched", never "sorted", "scored", "ranked" or "triaged". *Held by `tests/craft-ratchet.test.ts`.*
3. A worker never sees a number for their own match; they see a word. Employers see the number. *Held by `match-numbers-hidden-from-seekers`.*
4. Every fee figure an employer sees says "+ GST". *Held by `tests/craft-ratchet.test.ts`.*
5. Questions to Harry come in prose, one at a time, never through a picker. *A process rule, not a check.*

## Retired — delete on sight

**Colour:** `#FAFBF9` (the v2.1 ground) `#8CC63F` `#F2EDE1` `#FBF9F3` `#EBE5D6` `#DCD5C4` `#123324` `#0F3D22` `#141812` `#585E51` `#61675A` `#F7F8F6` `#F1F8F3`
**Type:** Newsreader · Inter · JetBrains Mono · Archivo · Fraunces · DM Sans
**Radius:** `3px` `4px` `6px` `10px` `14px` `24px`, and `32px` as a literal (the door reaches it only through its clamp)
**Shadow:** any `rgba(0,0,0,*)`

## Source-of-truth hierarchy

`src/index.css` (live tokens) → `docs/_canonical/topfarms-tokens.css` (gated copy) → this doc. `docs/DESIGN.md` remains the portal *implementation* contract (states, authorisation, a11y) and defers to this doc on every colour, type, shape and motion value. `docs/design/MARKETING-DESIGN.md` remains the marketing *layout and voice* guide and does the same. v2.1 and everything before it is history.
