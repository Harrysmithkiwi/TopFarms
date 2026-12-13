# Design uplift v3.0 · retro (GOAL step 7)

Run: 2026-12-12, one session, nine local commits (`a080537` → `0300c5e`), nothing pushed. Wave 7 landed after Phase 4: it waited on a question about a pinned test, then shipped with that string kept as it was.

## What went well
- **Disjoint tickets, run in parallel.** Each wave split into 4–6 tickets with no shared files. Nine agents in Waves 5–6 never collided on a file. Work no ticket owned (shared helpers, cross-ticket wiring) was always mine, done after the reports came in.
- **Ratchets that bite, watched failing first.** Every new guard was run against the old code before it counted: Dialog focus return, verification self-sync, the MarkFilled loading gate, the Phase 4 radius, weight and transition rules. Six ratchets ended at zero: design-gate 9→0, display-face floor 2/6/21→0/0/0, `transition-all` 23→0, `font-semibold` 50→0, bare `rounded` 8→0, off-scale radii 0.
- **The capture review found what tests could not.** A header that duplicated the sidebar (W4), a dashboard stuck on its skeleton (W5, timing), and admin empty states that crashed only because the capture fixture returned `[]` for object RPCs (P4).
- **Bugs found outside the brief:** document uploads stored a URL the signing function can't sign; Radix returned focus only to its own Trigger, so every app dialog dropped focus to `<body>`; admin rows opened twice per click; analytics printed raw cents beside dollar figures.

## What went badly
- **A bulk replacement stripped the props it should have kept.** Removing `onClick={onClick}` from `<td>`s also removed it from `<RowOpenButton>`; tsc caught it. Lesson: scope a bulk replace by context, not by string.
- **zsh globbing broke greps three times** (`--include=*.tsx` unquoted). Always quote include patterns.
- **One test edit was blocked by the classifier** (the Day 7 email greeting), and Wave 7 waited on Harry's answer. The goal said not to stop, but a classifier denial isn't mine to route around. Correct, but it cost ordering.
- **Agents' copy fixes collided with tests that pinned old copy** ("Drag and drop, or click to select", "All Regions", the native sort select). Tests that pin wording make copy work slow; pin the behaviour, not the string, unless the string is the rule ("Find work").

## What to carry
- Capture empty states with fixtures shaped like the RPCs (`scripts/design-states.mjs` now has `EMPTY_RPC`).
- Sentence case for titles and nav is now consistent across all three portals; keep it.
- Backend gaps logged in the wave handoffs, none faked: `jobs.sector` lacks horticulture, viticulture and forestry; `admin_get_system_alerts` returns no endpoint; revenue has no pagination; listing-fee GST basis unrecorded; `mark_job_filled` takes no hire date.
