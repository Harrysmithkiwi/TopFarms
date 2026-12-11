---
status: done
blocked_by: []
done_when: "npx tsc -b && npx vitest run tests/public-shell.test.tsx tests/landing-page.test.tsx tests/marketing-v12-port.test.tsx tests/display-face-floor.test.ts && npx vitest run && npm run design-gate && node scripts/contrast.mjs"
rows: [W2-chrome-01, W2-chrome-03, W2-chrome-04, W2-chrome-05, W2-chrome-06, W2-chrome-08, W2-chrome-09, W2-chrome-10, W2-chrome-11, W2-chrome-12, W2-chrome-14, W2-not-found-01, W2-not-found-03, W2-not-found-04, W2-not-found-05, W2-not-found-06, W2-home-05, W2-home-06]
---

# 01: Public shell, marketing kit and meta on canon

**What to build:** every public route sits on cream, inside a concept C header and footer, and its headings and actions speak v3.0. Nothing in the chrome or the site meta positions the product as New Zealand-only.

**Blocked by:** None (can start immediately).

- [ ] `PublicShell`: `bg-bg` ground; flex column with `<main id="main" tabIndex={-1} className="flex-1 …">` so the footer sits at the bottom of short pages; a skip link ("Skip to content") as the first focusable element, visible on focus. Keep `.v13-shell`, `data-aud`, the tabular-nums.
- [ ] `ShellNav`: sticky `top-0`, `bg-bg`, bottom rule in `border-divider`. Wordmark `font-bold`. From `lg`: links + Sign in + "Create a profile" (green pill) + "Post a job" (secondary pill). Below `lg`: wordmark, Sign in, a "Menu"/"Close" `<button aria-expanded aria-controls>`, and a `hidden`-toggled panel with the links (54px rows, divider rules) and both actions full width. Escape closes and returns focus to the button; crossing `lg` closes; choosing any link in the panel (route change) closes it. Focus stays on the button when it opens (disclosure, not a dialog: no focus trap, no scroll lock). Signed in: role links and avatar menu exactly as now, avatar 44px (`h-11 w-11`). Pills use `buttonClasses()` (below), not hand-rolled strings.
- [ ] `Button.tsx`: export `buttonClasses({variant,size,className})` returning the exact string `Button` uses; `Button` calls it. Behaviour of `Button` unchanged.
- [ ] `ShellFooter`: cream or white band per canon, same leaf lockup as the header, `font-bold`; the blurb becomes "Connecting agricultural employers with people looking for work." (no country); links `min-h-11`.
- [ ] `V12Kit`: `Display` → `font-black tracking-[-0.03em]`; any `Display` call site in the public pages whose clamp minimum is under 1.75rem is raised to 1.75rem. `Btn` → `font-bold`, `motion-safe:active:scale-[0.97]`, transition lists `color,background-color,border-color,scale`, `min-h-11` (md) / `min-h-13.5` (lg); `outline` and `onScene` become white on `border-border-strong`. Stale comments (Cormorant, Newsreader, Inter) corrected in V12Kit, Home, V12Sections — one line each, no history essays.
- [ ] `NotFound`: buttons via `Btn` (primary "Find work" → `/jobs`, secondary "Go home"); h1 `font-black tracking-[-0.03em]`; meta "TopFarms, farm jobs and farm staff."; curly apostrophe in "paddock’s".
- [ ] Meta (P2-1): `usePageMeta` DEFAULT_TITLE `'TopFarms — farm jobs and farm staff'`; `root.tsx` title/description/og:description without "New Zealand"/"NZ" (keep the sector list); `routes/jobs.tsx` meta and JobSearch's `usePageMeta` likewise ("Farm jobs — TopFarms").
- [ ] Home (production, interim, P2-1 only): eyebrow "NZ agricultural recruitment" → "Agricultural recruitment"; lede drops "across New Zealand"; feature strip "New Zealand only" → "Workers never pay" (stated on /pricing; keep the map icon or swap to an existing icon); hero preview "All of New Zealand" → "All regions"; the `italic` on the second hero line is removed (no Satoshi italic loaded).
- [ ] Delete `src/components/landing/TrustedByStrip.tsx` (unrendered; grep first that nothing imports it).
- [ ] New `tests/public-shell.test.tsx`: signed out (links, both actions, Menu opens, Escape closes + focus returns, skip link targets `#main`), signed-in seeker and employer (role links, avatar menu, Sign Out), `bg-bg` on the shell, rendered text has no "New Zealand".
- [ ] `display-face-floor` pins re-measured and lowered by mirroring the test's own filter; `landing-page` / `marketing-v12-port` assertions updated only where this ticket changed the copy they pin.

## Comments
- 2026-12-11 orchestrator: done_when re-run (tsc 0, 4 files 59 passed, design-gate 0); agent reported full vitest 157/1393, contrast 0, build 0. Deviations accepted: panel mounts children only when open; signed-in phone panel carries role links only; header pills md:h-11; nav z-40; footer cream; onScene kept as alias. Follow-ups routed: sticky-bar offsets → 04 (JobSearch:587, FilterSidebar:135) and 05 (JobDetail:524). public/llms.txt NZ + stale per-listing pricing fixed by orchestrator. Not done: skip-link target focus ring invisible (index.css, Phase 4); V12Roles:101 headline still 500 (Home port).
