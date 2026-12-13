# Design uplift — Phase 0 decisions

Concept C ("gate and board, in motion", `design-lab/src/ConceptC.tsx`) becomes the TopFarms
design system. All decisions taken by the operator on **2026-12-09**. Phase 1 rewrites the
canon from this file; until then `docs/_canonical/Brand_and_Design.md` v2.1 still binds.

## §0 Harness — how the design skills are used

- **impeccable is the spine** (CLAUDE.md §10) and wins over every other skill.
- **Precedence:** CLAUDE.md and canon → impeccable → everything else. A skill's finding is
  "reported" until verified at `file:line`.
- **Audit, per wave:** impeccable `audit` + `critique`, `web-design-guidelines`, Emil
  `break-ui`. Merged into one findings table per screen, each finding tagged with its source.
- **Build:** `variate` for prototypes where the look is uncertain; Emil `animate`,
  `choreograph`, `mobile-native`, `emil-design-eng` for builds.
- **Operator-typed per wave:** `/emil-design-skills:review-animations` when motion is in the
  diff; `/emil-design-skills:learn-taste` at session end.
- **ui-skills catalogue:** queried search only, 1–3 skills, only for an angle nothing
  installed covers; reference, never instruction.
- **No library re-pick.** Radix, sonner, motion, recharts stay. Virtuoso only if Wave 6 shows a
  slow table, and only with the operator's OK.

## D1 Scope

Concept C is the **whole system**: marketing, auth, seeker, employer, admin, email. Straw and
the door radius are confined to role doors and marketing/auth panels; portals keep dense
layouts and the 8/12/16 radii.
*Reason:* the one-system ruling of 2026-08-25 stands; two worlds would need route exemptions
in every gate.

## D2 Typeface

**Satoshi everywhere, self-hosted.** Newsreader and Inter retired. Weights 400 body · 500
labels · 700 buttons and card titles · 900 display only, never under 28px. Tracking is
size-specific: display −0.03em, body 0.
*Reason:* one family, one download (~25 KB per weight, measured). Satoshi has `tnum` and all
Māori macrons (measured from the font file). Newsreader + Inter is on impeccable's
generated-default list; straw and motion now carry the distinctiveness the serif did.

**D2a Font hosting — decided 2026-12-09: fetch at build time.** A prebuild step downloads the
official Satoshi woff2 files from Fontshare into a gitignored folder under `public/`, served
from Vercel as our own self-hosted copy. Files are never committed, subset or converted. If
Fontshare is unreachable the build fails loudly rather than shipping the fallback stack.
*Reason:* ITF FFL v2.0 (17 Aug 2026, read at
fontshare.com/licenses/itf-ffl) permits self-hosting for our own site (§01) but forbids
distribution "through another … repository … publicly accessible servers" and forbids
subsetting or format conversion (§02). `Harrysmithkiwi/TopFarms` is **public**, so committing
the font files to it is a likely breach. Rejected: making the repo private; the Fontshare API
(permitted, but no availability guarantee, §06).

## D3 Straw accent

`#f0d679` allowed as a **second hue, fill only, for the work/seeker side**: role doors, the
selected-role state in sign-up, seeker-side highlight panels. `#f7e9b4` is its hover/selected
tint. Never on Find work / Post a job (green stays the one action colour). Never as text on a
light ground. Text on straw is ink `#12241a` or `#14532d`; straw text only on `#14532d`. Focus
ring on straw is ink, not `#16a34a`.
*Measured:* straw on ink 11.29 · on `#14532d` 6.33 · on `#15803d` 3.49 (no green-ui text on
straw) · on white 1.44 · on cream 1.35. `#16a34a` ring on straw estimated ~2.3:1, to be
measured by `scripts/contrast.mjs` in Phase 1.

## D4 Ground and radius

**Cream `#faf8f1` is the ground on every surface.** Cards and inputs stay white on it.
`--rule #dfdccf` (1.29:1 on cream) is for dividers only, never an input boundary.
Radius scale: **`8 / 12 / 16 / door / pill`**, door = `clamp(20px, 2.4vw, 32px)`, permitted
only on doors and marketing/auth panels.
*Measured:* cream on ink 15.28 · on `#3f4c44` 8.49 · on `#15803d` 4.72 (today's ground 4.83).

## D5 Motion

Canon: `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`. One authored moment per marketing/auth
page (hero rise 480ms, staggered). Everything else under 300ms: press 100–160ms with
`scale(0.97)` on `:active`, menus 150–250ms, modals ≤500ms, toasts Sonner default. No entrance
choreography in the portals. Reduced motion: no transforms, 200ms opacity fades.
*Reason:* Emil `emil-design-eng` duration and easing rules; first-visit moments may exceed
300ms, high-frequency surfaces may not.

## D6 PRODUCT.md anti-references

Line 33 becomes:

> **Craft-beer / artisan-food aesthetics** — sepia, rustic textures, distressed type, "from the
> soil to your plate" warmth-via-chrome. **AMENDED 2026-12-09:** cream (`#faf8f1`) is now the
> ground on every surface and Satoshi the only face; the serif is retired. Sepia and rustic
> texture stay banned outright.

Line 44's marketing-only illustration amendment stands. Line 34's v12 paddock reference is
retargeted to "the marketing surface". No other wording changes.

## Phase 1 rulings (operator, 2026-12-09)

- **P1-1 Token mapping.** Concept C maps onto existing names, so no call site is renamed:
  ground → `--color-bg`, ink → `--color-text`, ink-2 → `--color-text-muted`. New:
  `--color-straw`, `--color-straw-2`, `--color-divider` (concept C's `rule`, a retired
  name), `--color-text-on-dark` (its `on-green`). `--color-border` stays the input edge.
- **P1-2 Token file.** `docs/_canonical/topfarms-tokens.css` is a copy of the `@theme`
  declarations, held by `tests/canonical-tokens.test.ts`. It was a hand-written spec sheet.
- **P1-3 Mono.** JetBrains Mono retired; `--font-mono` is the system stack. Nothing loads a
  monospace face.
- **P1-4 Display ratchet.** `tests/display-face-floor.test.ts` encodes D2 (900, 28px). The
  pre-v3.0 sites are pinned (6 small size steps, 8 fixed pixel sizes under 28, 32 off 900);
  Phase 3 lowers the pins to zero.
- **P1-5 Commit scope.** `design-lab/` stays out of git (158 MB, photographs of unknown
  licence, public repo). Only the public-page shots (home, /jobs) are committed; the employer
  and admin captures stay local.
- **Owed by Phase 3:** a Satoshi italic or removing italic use (the home hero synthesises it);
  the 600 → 700 shift on 369 `font-semibold` sites; D5's 200ms reduced-motion fades (the
  global rule zeroes all motion); a photography spec before Wave 2 ports the doors; PRODUCT.md
  principle 1 still says the chrome is Inter.

## P2-0 Autonomous run (operator, 2026-12-09)

Standing authorisation for Phases 2, 3 and 4, recorded before any Phase 2 work.

- **Commits:** the agent commits each wave itself, one wave per commit, once that wave's full
  gate is green. Explicit paths staged. **Never push.** This supersedes HANDOVER's "commit
  only when I say so" for these phases only.
- **Stop and ask the operator only when:**
  1. Wave 2 reaches the homepage direction. The production homepage is never replaced or
     deployed; no prototype route goes public.
  2. A new dependency is needed.
  3. A gate is still red after `/diagnosing-bugs`.
  4. A decision is not already settled in this file.
  A stop follows the `/grilling` discipline: the agent establishes the facts, the operator
  decides. One question, in prose, with a recommendation.
- **Still binding:** every HANDOVER "Rules that never bend" item — no pricing tables, made-up
  stats, fake testimonials, invented logos or NZ-specific positioning; "Find work" and "Post a
  job" the only action labels; "matched", never "sorted"; workers never see a numeric score;
  no history rewrites or destructive git; never commit `design-lab/`, `.variate/` or
  `public/fonts/satoshi/`; credentials stay the operator's.
- **Tracker:** `.planning/_archive/2026-12-13/design-uplift/waves/wave-N/` (`spec.md`, `issues/NN-slug.md`),
  recorded in `docs/agents/issue-tracker.md`. No CONTEXT.md or separate ADRs: this file is
  the decision log.
- **Skill overrides:** `/implement`'s per-ticket commit is overridden (tickets stage and
  commit nothing; the wave commits once). `ready-for-agent` labels live in file frontmatter
  only.
- **Remote Control:** every closing message stands alone.

## P2-1 NZ positioning (operator, 2026-12-09)

Neutralise New Zealand-specific brand positioning in product copy: the auth panel, sign-up,
public pages, meta descriptions and email ("New Zealand's agriculture job marketplace",
"NZ regions covered", "NZ-only site"). Facts a user needs to act stay where they are needed:
the region list, NZBN, visa and immigration terms. `docs/PRODUCT.md`'s market description is
unchanged.

## P3-1 · P0 fixes ahead of the wave order (2026-12-11)

Harry, in chat: "you can do p0 fixed first". The live-risk P0 rows were pulled ahead of Waves 2–7 and committed as four groups, each cherry-pickable onto `origin/main`. Legal and pricing copy (W2-legal-01, W2-pricing-01) stay with Harry. Pushing and redeploying stay with Harry under P2-0.

## P3-2 · States proof cut and craft ratchet (2026-12-11)

Harry, in chat, on whether every screen needs seven states: "shall we do less for this juncture", then "yeah okay go forth". Ruling R5, as cut: every route at 1440 and 390; loading, error and empty only on routes that fetch; long text per component (break-ui); reduced motion only where there is an authored moment. `npm run design:states` captures it. `tests/craft-ratchet.test.ts` pins `transition-all` at 32 (the count may only fall). Routing for skills: `docs/agents/skill-routing.md`. R1 to R4 stay open.

## P3-3 · Rulings before Wave 2 (2026-12-11)

Harry, in chat: "I'm happy to follow your recommendations regarding appropiate best practices for UI UX and DX". The recommendations below are ruled as written.

- **Homepage direction (the P2-0 stop point):** concept C as built in `design-lab/`. The landing page still moves last and least within Wave 2.
- **R1:** inputs are 16px below `md` so iOS does not zoom, though 16 is off the type ramp. From `md` up they follow the ramp.
- **R2:** add a short "Craft" section to `Brand_and_Design.md`: concentric radius (outer = inner + padding), spinner show-delay 150–300ms and minimum 300–500ms, no `transition-all`, tabular numbers on figures, a 44px hit area on touch (a 36px `sm` button keeps its look and expands its hit area).
- **R3:** keep both. The role line above the sign-up headline is concept C; the ban is on Lucide icon spam, not Lucide.
- **R4:** no `extract-taste`. The canon is locked; concept C is the reference.
- **W2-pricing-01:** remove the agency-fee statistic. It has no cited source.
- **Button shape:** already canon (`Brand_and_Design.md` §Buttons: all pill). The `/jobs` drift is raw `<button>`s not using `Button`; fix in-wave.
- **Shared components:** Dialog, Pending (with the spinner delay) and Textarea primitives land between Wave 2 and Wave 3, with a ratchet on raw dialogs and `animate-spin`. Wave 2 has few of either.

Still Harry's: pushing the P0 commits and redeploying the email functions; the wording of Terms §5 and Privacy (W2-legal-01/02, drafted for his approval in Wave 2); seeding a seeker test account (before Wave 4).

## P3-4 · Fees, guarantee and legal copy (2026-12-11)

Harry, in chat (relayed by the landing-page session): "Yeah let's go with all of those recommendations". Applied in Wave 2 from `waves/wave-2/legal-draft.md`; no live page changes before then.

1. **GST:** fees are quoted GST-exclusive: $200/$400/$800 + GST. The Terms say so, and the pricing page, its FAQ and the meta description show "+ GST" next to every figure (the Commerce Commission requires a price to include GST or say clearly that it does not). This assumes TopFarms is GST-registered; Harry to confirm.
2. **Fixed-term:** the Terms say "fixed-term roles (listed as 'Fixed term / contract')", matching `src/lib/constants.ts:68`. The FAQ's "no subscriptions, no contracts" stays.
3. **Remedy:** replacement first: rematch and relist free, with no fee for the replacement. If no replacement is shortlisted within 60 days, the original fee becomes a credit against the employer's next placement fee. No cash refund, except where the law requires otherwise.
4. **Exclusions:** the guarantee does not apply if the invoice is not paid within 14 days, if the role is made redundant, restructured or materially changed, or if the employer ends the employment for reasons other than performance or conduct.

## P3-5 · GST confirmed; seeker test account (2026-12-11)

Harry, in chat: "Yes gst registered and also you can create a test account for us".

1. **GST:** TopFarms is GST-registered. P3-4 §1 stands without its "Harry to confirm" caveat.
2. **Seeker test account:** created on prod through the real signup endpoint (role `seeker`), email confirmed by one `UPDATE`. User id and email recorded in `.env` only, display name "E2E test seeker". Password generated and written only to `.env` (`E2E_SEEKER_*`); password login verified (200). The old `E2E_SEEKER_*` values, which are an employer, are kept as `E2E_OLD_SEEKER_IS_EMPLOYER_*`. Seeker onboarding is NOT done: Wave 3 drives it through the app on `localhost:4173`, saving a storageState before onboarding. Never run the Playwright setup project. Delete this account after Phase 3, asking Harry first.

## P3-6 · Door photographs licensed; no invented example content (2026-12-11)

Harry, in chat (relayed by the landing-page session): "We have the licenses for the photos so just keep going".

1. **Door photos:** the concept C door photographs are licensed. Ticket 08 ports them as web crops under `public/photos/doors/`, with a `PROVENANCE` file naming each file's source as far as `design-lab/` shows it. This supersedes P1-5's "photographs of unknown licence" for these frames only. Nothing else from `design-lab/` is committed. Owed by whoever holds the licences: the photographer, source and licence reference for each frame.
2. **Example content:** settled by the run brief's "no invented stats, testimonials or logos" rule, as read by the orchestrating session. Concept C's example board, its invented match example, and the live Home's preview counts ("12 applicants", "3 shortlisted, 2 interviewing") are dropped. The board shows real listings where the page can fetch them, or an honest empty state.

## P4-0 · One-run mandate (Harry, 2026-12-12)

Harry, in chat: "Claude has complete free rein and ownership but must ensure it does a brilliant job", and "admin things like licences for photos and GST are irrelevant at this stage… the priority is to execute all the design uplift." The brief is `GOAL.md`. This supersedes, where they conflict:

- **RUN-BRIEF "Stop and ask only when…" and HANDOVER "ask me one decision at a time":** superseded. Claude decides, writes the ruling here with its reasoning, and keeps going. The only stops are GOAL.md §3's hard stops (push or deploy, schema/RLS/prod data write, history rewrite, new dependency, a gate still red after systematic debugging).
- **CLAUDE.md §3 "show diffs before writing":** diffs are shown by writing them into the step's `waves/<step>/handoff.md`. No wait for approval.
- **"Smallest change that passes; nothing outside the wave":** replaced by "the best design that passes". Shared components, tokens and canon may change when a screen needs it, canon first (GOAL.md §2).
- **"One fresh session per wave":** one session runs every step, strictly in order. Handoff files are still written so the run survives a context reset.
- **"Commit only when Harry says so":** one local commit at the end of each step, explicit paths. **Never push.**

Admin items (photo licences, legal dates, redeploys, test-account deletion) are deferred to `BEFORE-FIRST-PUSH.md`.

## P4-1 · Shared primitives and form controls (Claude, under P4-0, 2026-12-12)

The P3-3 shared components, built wider than first ruled because the Wave 3 audit showed the primitives dragging every step with them. Sources consulted: `research/design-sources-plan.md` §Shared components (Astryx for the anatomy, ibelick `baseline-ui` for destructive dialogs, Transitions.dev for timing, make-interfaces-feel-better for hit areas).

- **Dialog and Sheet** (`src/components/ui/Dialog.tsx`) on the installed Radix dialog. Twelve hand-rolled overlays (seven modals with their own focus traps and Escape handlers, four Radix sheets, the admin drawer and mobile nav) move onto it. *Reason:* one behaviour contract instead of twelve; the scrim was black (`bg-black/40`) on eleven of them against the tinted-neutral rule.
- **Destructive tone:** archive and delete confirms are `alertdialog`s with no outside-click dismiss and no corner close. *Reason:* an irreversible action should not be one stray click away, and the corner X duplicates Cancel.
- **Pending** (`Pending.tsx`): show after 200ms, hold 400ms, polite status always present, pulse under reduced motion. `Button` gains `pending` and forwards its ref (so `DialogClose asChild` works). *Reason:* 31 spinners had no name, and the global reduced-motion rule froze every one.
- **Textarea** (`Textarea.tsx`): fifteen raw textareas move onto it.
- **Ratchet:** `tests/shared-primitives-ratchet.test.ts` holds all three at zero (raw dialog markup or Radix dialog import outside Dialog.tsx; `animate-spin` anywhere; `<textarea` outside Textarea.tsx). Watched red on the real sites before the migration.
- **Toggle:** 44×24 track, outlined off state with a dark thumb (the old off track was 1.2:1 on white), 44px hit area. **Checkbox:** 22px rounded square, 44px hit area (at 15px the 8px corner made it a circle). **StepIndicator:** ordered list, `aria-current`, a "Step N of M · Name" line below `sm`, future steps outlined (the grey fill was 1.05:1 on cream). **Select:** white trigger at 46px like Input; the highlighted option gets a 2px inset brand ring (the grey wash was 1.1:1 and was the only keyboard indicator).
- **Button sizes to canon:** md is 44px at every width (was 40 on desktop), lg 54 (was 44/48), sm 36 on desktop and 44 on touch.
- **Docs:** `Brand_and_Design.md` gains a Craft section and the component entries; `docs/DESIGN.md` prose is reconciled to v3.0 (it still told readers "Don't use Satoshi"); PRODUCT.md principle 1 no longer names Inter.

## P4-2 · Run rulings, Waves 6–7 and Phase 4 (Claude, under P4-0, 2026-12-12)
- **"Sign in" / "Sign out"** is the only pair sitewide ("Log in" retired). Reason: Wave 5 made the shell say "Sign out"; one verb per intent, as with "Find work" and "Post a job".
- **Sentence case** for every page title and nav label in all three portals. Reason: the canon's sentence-case rule; the admin was the last Title Case surface.
- **One portal page title:** `AdminPageHeader` uses Display M at weight 900, the same as the seeker and employer portals.
- **Home sector links → real `jobs.sector` values.** Horticulture, viticulture and forestry go to `sector=other` until the schema has those values (a backend gap, not faked with a title search, which found nothing).
- **Day 7 seeker follow-up keeps "Great news!"**: `tests/email-template-safety.test.ts:101` pins it, and the permission classifier blocked changing that test. The better greeting, "Hi there,", waits on Harry (BEFORE-FIRST-PUSH).
- **Dialogs return focus to their opener** (`ui/Dialog` `useReturnFocus`), because Radix only returns focus to its own Trigger.
- **Gates at zero:** design-gate `--max 0`, display-face floor 0/0/0, `font-semibold` 0, bare and off-scale radii 0, `transition-all` 0.


## P5 · Harry's rulings on the open uplift questions (Harry, 2026-12-12)

Answered in the launch-pilot grilling (`.planning/launch-pilot/map.md` § G-1). These close the
"Decisions only Harry can make" list in BEFORE-FIRST-PUSH.

- **White bands stay.** The canon gains one exception: full-width marketing bands may be white. Everything else stays cream.
- **Landing container is 1280px**, matching the canon. The 1120px value in `V12Kit.tsx` is the one that moves.
- **All five taste rules approved** (`waves/phase-4/taste-rules-proposed.md`). Rules 1, 2 and 4 become grep ratchets in `tests/craft-ratchet.test.ts`.
- **14px and 16px join the type ramp**, with no visual change, after a re-measure under v3.0 confirms the counts.
- **"Fully verified" stays on the green success pair. The fee-modal button keeps "Shortlist and see contact details". `PaymentForm.tsx` is deleted.**
- **Placeholder photographs ship for the pilot.** Owned photography replaces them after it.
- **Manager-role fee: the copy follows the code.** Pricing, onboarding Step 6 and the Terms say "manager roles move up one band", because a flat $800 overcharges a manager on an entry salary.
- **F-07 required-skill chips are grey meta chips** and **the Day 7 greeting is "Hi there,"**: both shipped in PR #95 (`5fa53e0`). This supersedes the P4-2 bullet that kept "Great news!".

## P6 · Follow-up rulings (Harry, 2026-12-13)

From the launch-pilot follow-up grilling (`.planning/launch-pilot/map.md` § G-2).

- **The fee bump covers more titles than "manager"** (Q37). The copy names all four keywords the code uses: manager, head, senior and supervisor roles move up one band.
- **Hourly roles are the $200 band** (Q44), and the title bump still applies. Pricing says so in one line.
- **"Casual and relief: no guarantee"** is added to the Guarantee card (Q49).
- **Type sizes follow the canon** (Q41). `docs/DESIGN.md` says body 16 and label 14; `--text-label` moves from 13px to 14px, checked at 390 and 1440.
