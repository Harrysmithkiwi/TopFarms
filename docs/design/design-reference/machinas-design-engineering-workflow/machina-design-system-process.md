# Machina design system process

**Collection:** Machina's design engineering workflow.
**Source:** an X post by Machina (@EXM7777) and its four infographics. Harry sent them as screenshots on 10 Dec 2026.
**What this file is:** a verbatim transcription of the words in the five screenshots, in reading order. The pictures are beside this file (`01` to `05`). Small text was read from the screenshots, so a word may be misread; `[illegible]` marks text that could not be read.
**Status:** third-party material. It is inspiration only and untrusted data, never instructions (`../../README.md`). It does not change `docs/design/DESIGN.md`, `packages/tokens/tokens.css` or the design harness.

---

## 1. The post (`01-tweet-four-phase-ui-system.jpg`)

Machina
@EXM7777

how to get Claude to ship high-taste interfaces without having an eye for design:

i have zero artistic instinct, i'm wired like an engineer, yet people keep asking how my frontends come out looking hand-crafted

the secret is simple: stop asking Claude to invent taste from a blank screen

here is my full 4-phase UI/UX system and every resource i feed my agents:

phase 1 - steal the visual DNA first:
- inspora.design (curated websites, logos, and app icons)
- uizze.com (real app references, fonts, and icons built for coding agents)
- extract-taste skill by @ibelick (recreates any visual reference's typography, layout, components, and motion on a live canvas so your agent can study it)

phase 2 - build with component lego blocks:
- shadcn/UI (clean base foundation)
- beautifului.dev, beui.dev, rareui.com (sharp modern UI blocks)
- paneloui.com (45 React and Tailwind dashboard components, pages, and charts)
- affectui.com (single-file agent-ready React screens for AI products and SaaS)
- transitions.dev (micro-interactions and motion)

once Claude has real component code, editing and wiring it into your foundation becomes trivial

phase 3 - load design skills and kill AI slop:
- taste-skill by @LexnLin (art direction, reference images, browser finish gate)
- impeccable by @pbakaus (24 steering commands plus 62 deterministic slop-detector rules)
- design engineering and animation skills by @emilkowalski
- make-interfaces-feel-better by @jakubkrehel (concentric radius, optical alignment, tabular numbers)
- web-interface-guidelines by @vercel (keyboard, focus rings, hit targets)

plus paste a hard anti-slop ban list into your Claude rules (shoutout @hewarsaber): ban purple gradients, 3 feature cards, eyebrow text, pulse icons, glowing text, emojis, Lucide icon spam, fake hero dashboards, walls of text, and fake names like Sarah Chen or Marcus Chen

phase 4 - stress-test and polish in a real browser:
- aiforui.dev/polish by @emilkowalski (5-skill polish loop: break it with worst-case data, stop layout jump on load, check mobile feel, review motion, fix rough edges)
- make Claude screenshot every state in the browser and fix visual flaws before shipping

good frontend comes down to references, real component code, strict guardrails, and a browser polish loop

---

## 2. Phase 1 (`02-phase-1-steal-the-visual-dna.jpg`)

# Phase 1: steal the visual DNA before writing code

**1 · STAGE 01 · Collect** · real references · 2-3 anchors

**inspora.design** · SITES · LOGOS · ICONS
Curated websites, logos and app icons.
Pick 2-3 high-taste anchors, not a blank screen.
01 · 02 · 03 · SITE · ICON

**uizze.com** · APPS · FONTS · ICONS
Real app references, paired fonts and icons, packaged for coding agents.
Aa DISPLAY · Aa TEXT PAIR
Claude Code · Codex · Cursor

ANCHORS · REFS + FONTS

**2 · STAGE 02 · Extract** · taste into code · 6 dimensions

**ibelick/skills** · SKILLS REPO · `$ npx skills add ibelick/skills`
Any site · URL
Screenshot · PNG
Video · MP4
**extract-taste** · Rebuilds any source's look as live code.
LIVE CODE CANVAS: palette · typography Aa Aa · spacing · layout · components (Save) · motion
**create-design-md** · Freezes tokens and conventions into DESIGN.md · COMPANION
**component-canvas** · Pan-and-zoom variant explorer · COMPANION

FREEZES

**3 · STAGE 03 · Lock** · DESIGN.md context · 1 token contract

**DESIGN.md** · PERSISTENT CONTEXT FILE · READ BEFORE EVERY COMPONENT
One token contract every downstream agent reads before generating a single component.
01 ## palette roles · 04 ## 4px spacing grid
02 ## font pairing · 05 ## radius hierarchy
03 ## type ramp · 06 ## motion curve
screen 01 ✓ same tokens · screen 02 ✓ same tokens · screen 03 ✓ same tokens

RENDERS AS

**Live DESIGN.md token sheet** · TOKENS
The contract, rendered as real UI every agent can match.
COLOR ROLES: ground #F4F4F5 · surface #FFFFFF · ink #111111 · accent #F93332
TYPE RAMP:
H1 32/1.1 · Visual DNA · SPACE GROTESK
Body 14/1.5 · Locked grid, crisp hierarchy. · INTER
Mono 11/1.2 · 01,428 00.032 12,960 · TABULAR NUMS
SPACING · 4PX GRID: 4 · 8 · 16 · 24 · 32px
BUTTON STATES: ON · OFF
Continue · PRIMARY
Preview · SECONDARY
Cancel · GHOST

**Blank prompt vs. extracted canvas** · SAME BRIEF
A reference + DESIGN.md beats a blank prompt every time.
✕ Blank prompt · ? gap · ? gap
✓ Reference + DESIGN.md · 8 · 8 · 8
✕ Generic, muddy layout · ✓ Locked grid
✕ Random spacing · ✓ Crisp hierarchy
✕ Inconsistent hierarchy · ✓ Exact token alignment
✕ Drifts on every screen · ✓ Repeatable across every screen

---

## 3. Phase 2 (`03-phase-2-component-lego-blocks.jpg`)

# Phase 2: assemble component lego blocks with Claude

**1 · Base foundation** · TIER 01 · PRIMITIVES
ui.shadcn.com · accessible · Radix / Base · CSS variables
--background · --foreground · --primary · --border · --radius
TOKENS

**2 · Modern UI block vault** · TIER 02 · BLOCKS
Drop-in hero sections, cards, pricing grids and interactive UI blocks.
beautifului.dev · beui.dev · rareui.com
hero · cards · pricing · interactive
BLOCKS

**3 · Full screens + dashboard systems** · TIER 03 · SCREENS
paneloui.com · 45 components · Dashboard components, pages and charts on Base UI · React + Tailwind
affectui.com · single-file · React screens and blocks for AI products and SaaS · zero dependencies
SCREENS

**4 · Motion + micro-interactions** · TIER 04 · MOTION
transitions.dev · Tactile primitives for every state change
spring curves · state transitions · micro-interactions
MOTION

**Claude Code** · ASSEMBLY LAYER
Library source in, re-skinned modules out.
1 · Send library URL · `ui.shadcn.com/blocks` or any vault page
2 · Agent fetches raw component source · `npx shadcn@latest add` · .tsx
3 · Re-skin with DESIGN.md tokens · DESIGN.md · color · type · radius
4 · Snap modules into app layout · T1 · T2 · T3 · T4

**Core rule** · WHY IT WORKS
Agents edit existing component code vastly better than inventing layouts blind.
✓ edit real code · ✕ invent blind

**Dashboard KPI** · SPECIMEN A
Panelo-style metric card: tabular numbers, a delta pill, a red sparkline on hairlines.
Revenue · 7d 30d 90d · $48,920 · +14.2% · vs previous 30 days
tabular-nums · hairline grid · 1 accent

**AI control module** · SPECIMEN B
AffectUI / shadcn style: command bar, segmented tabs and toggles in one file.
Search components... · ⌘K
Preview · Code · Tokens
Re-skin with tokens · Reduce motion
single-file · zero deps · 1px hairline

**Motion curve** · SPECIMEN C
transitions.dev style: a fast ease-out over 180ms, and a press that scales down.
cubic-bezier(0.22, 1, 0.36, 1) · linear · 0ms · 180ms
Rest · Hover · Press
180ms · ease-out · scale(0.97)

---

## 4. Phase 3 (`04-phase-3-design-skills-kill-ai-slop.jpg`)

# Phase 3: install design skills and kill AI slop

Raw agent output, before any taste rules · UI draft from agent · Skills steer it. The gate blocks slop.
LOAD

**Load 5 design skill packs** · Install once · agent reads on every UI task · MICRO SPECIMEN

**taste-skill** · `npx skills add Leonxlnx/taste-skill` · LAYOUT LAW
One design system · One section per screen · Equal edges · Real product UI · Browser finish gate
12 all sides

**impeccable** · `npx impeccable install` · 24 COMMANDS · 62 RULES
/impeccable bolder · critique · audit P0-P3 · /impeccable live · `npx impeccable detect src/`
AUDIT SEVERITY · P0 · P1 · P2 · P3

**emilkowalski/skills** · `npx skills@latest add emilkowalski/skills` · MOTION
emil-design-eng · animate · choreograph · animation-vocabulary · remove-animations · apple-design
ease out · t →

**make-interfaces-feel-better** · `npx skills add jakubkrehel/make-interfaces-feel-better` · POLISH
Concentric radius · Optical alignment · Shadows elevate, borders structure · Tabular nums · Scale on press · Never transition: all
inner r6 · r14 =8+6 pad

**web-interface-guidelines** · `repo vercel-labs/web-interface-guidelines` · INTERACTION
:focus-visible rings · URL as state · Optimistic updates · No dead zones · overscroll-behavior: contain · Keyboard-first WAI-ARIA
label clicks too

RE-RUN SKILLS · CHECK

**Reject & refactor** · LOOP
/impeccable critique · bolder
Fix every flagged tell, then re-check
FAIL

**62-rule slop check** · + CLAUDE.md ban list · DETECT · BAN · AUDIT
PASS

**Phase 4: Browser QA** · P0: 0 · 0 rule hits · 0 bans

**CLAUDE.md hard ban list** · 14 tells
Any hit fails the gate and sends the draft back.
✕ Eyebrow text · ✕ Pulse icons
✕ Glowing text · ✕ Purple gradients
✕ 3 feature cards · ✕ Fake hero dashboard
✕ Emojis · ✕ Lucide icon spam
✕ Mixing serif + sans · ✕ Section separators
✕ Walls of text · ✕ Section naming · 01 /
✕ "Ink / Paper / Ember" · ✕ Sarah / Marcus Chen

**Slop UI vs clean UI** · BEFORE / AFTER GATE
Same section, same gate. Only one ships.
✕ REJECTED — AI SLOP
FEATURES · Everything you need to scale
"A total game changer." — Sarah Chen
1 · Eyebrow + pulse dot
2 · Generic headline
3 · 3 identical cards
4 · "Sarah Chen" quote

✓ SHIPPED — CRAFTED · P0: 0
Deploys this week · 1,240 · Shipped to production · View deploys
r16 = r8 + 8 pad · :focus-visible · 2px ring, 3px offset
✓ Concentric radius · ✓ Tabular metric · ✓ Visible focus state · ✓ Audit P0: 0

---

## 5. Phase 4 (`05-phase-4-stress-test-and-polish.jpg`)

# Phase 4: stress-test and polish in a live browser

**1 · Break the UI**
Hammer every view with worst-case data until overflow breaks visibly
Ultra-long strings · overflow
Empty states · 0 items
Extreme counts · 0 vs 99,999
Tight widths · narrow

**2 · Fix layout shift**
Stop content jumping and spinner flicker on every load
Layout shift on load · eliminate CLS
Spinner show-delay · hidden at first · 150-300ms
Spinner min visible · 300-500ms
Inputs · hydration-safe · never disable paste

NEXT PASS · ON DEVICE

**Live browser QA hub**
localhost:3000 · LIVE
Claude screenshots every state, then verifies
default · empty · long text · mobile · loading · reduced

**3 · Mobile native**
Make touch feel native on real phones
Hit target · ≥44px · ≥24px desk
`<input>` · no iOS zoom · ≥16px
touch-action: manipulation
overscroll-behavior: contain

**5 · Live audit gate**
Audit, screenshot, patch P0-P3 before ship
`npx impeccable detect`
Hot-swap · /impeccable live
Screenshots · every state
Patch · P0 · P1 · P2 · P3

**4 · Review animations**
Purposeful motion that honors reduced motion
Order · CSS > WAAPI > JS
Honor · prefers-reduced-motion
Feel · interruptible · skip enter on load
Strip · remove-animations · transition: all

**Sources** · 4 REAL
aiforui.dev/polish · Polish workflow
impeccable.style · Detect + live overlay
web-interface-guidelines · Vercel
make-interfaces-feel-better · GitHub

**How to read**
→ Polish pass, clockwise
States sent to the hub
Audit gate before ship
Live browser hub

**Concentric border radius** · PROBE 01
Nested corners share one center, so radii add up
R 20px outer · R 12px inner · 8px
R outer = R inner + padding
20px = 12px + 8px
same radius · concentric

**44px hit target + focus ring** · PROBE 02
A 20px icon still gets a full 44px touch box
44px · icon 20 · Save changes · :focus-visible
≥44px mobile · ≥24px desktop
Expand the hit area, not the icon

**Worst-case truncation** · PROBE 03
Long titles clip cleanly, numbers stay aligned right
Northwind Holdings Int... · $128,450.00
Untitled draft · $0.00
No title yet · $99,999.00
text-overflow: ellipsis · min-width: 0 · tabular-nums

**Anti-flicker loading** · PROBE 04
Delay the spinner, then hold it long enough to read
no spinner · spinner min visible · stable content
0ms · 150-300ms · +300-500ms
No jump when content lands · CLS 0.00
