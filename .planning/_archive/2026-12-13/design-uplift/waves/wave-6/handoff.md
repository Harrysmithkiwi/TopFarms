# Wave 6 · Admin portal: handoff

**Step:** GOAL.md step 5. The spec is `spec.md`; `audit/wave-6.md` (90 rows) set the floor. Four tickets (A–D), plus follow-ups I picked up from the reports.

**Sources** (per `research/design-sources-plan.md`, §Wave 6):
- shadcn data-table and PaneloUI Records Table, for the table states: loading announced, empty as a status, error with a retry that re-enters loading, and a separate unauthorised state.
- make-interfaces-feel-better hit areas: 44px nav rows, tabs and icon links.
- Transitions.dev drawer timing: the drawer already ran on `ui/Sheet` at 240ms `--ease-out` with a reduced-motion fade, so nothing changed.
- Virtualisation was skipped: it would be a new dependency, which is a hard stop, and no list needs it (largest is 394 staging rows, paginated).

## What changed
**Shell (A):**
- `AdminLayout` has a skip link to `#main`.
- `AdminTable`: hover and pointer only on rows that open something; `ErrorState` with retry; empty state is a status; sort buttons have focus rings; `isAuthFailure` is exported.
- `DrawerShell` returns focus to the opener after close.
- `KpiCard` reads "↑ 25% vs prior day" or "No figure vs prior day", and has an optional `period`.
- `ProfileDrawer` has four states and the person's name as its title.
- Charts: token radius, empty data no longer crashes, and an sr-only data table.
- `AdminSidebar`: sticky rail, 44px rows, no `transition-all`.

**Briefing, analytics, revenue (B):**
- Each page has one status (loading, ready, error, unauthorised). An empty RPC response counts as an error, not a blank page.
- The briefing shows the scheduled-jobs health it already fetched, and stops claiming "last 24 hours", which the RPC never filtered.
- Revenue states its periods ("all time", "now") and marks fees ex GST. It shows uncollectible amounts and waived counts, which the RPC returned but the page never showed.
- Analytics: fixed raw cents printed beside dollars, NZD formatting, and internal refs removed from the copy.

**Lists (C):**
- Names fall back to email. "Email verified" replaces "Email". Status slugs are now words. Titles clamp at two lines.
- Placements: retry refetches and the summary has four states.
- Documents queue: tabs follow the ARIA pattern; reject is a destructive Dialog with an inline error; View opens its tab inside the click so popup blockers allow it.

**Leads (D):**
- Rows open by keyboard.
- Approve, reject and suppress need a button press. The remaining shortcuts can be turned off (WCAG 2.1.4) and no longer take arrows or Enter.
- Bulk actions confirm in a Dialog.
- `LeadsWorklist` and `LeadsFunnel` now have their loading and error states; the funnel's retry was a no-op.
- `LeadContact` icon links have names.
- The mailto carries only the subject; the body is copied to the clipboard.
- Fixed a duplicate React key in `AdminLeads`.

**Follow-ups (mine):**
- **`ui/Dialog`** returns focus to whatever opened it. Radix only returns focus to its own Trigger, and app dialogs open from outside buttons, so focus fell to `<body>`. Fixed in the primitive, for every Dialog and Sheet in the app. `tests/wave6-G-dialog-focus` fails on the old Dialog.
- **Rows opened twice.** EmployerList, SeekerList and JobsManagement had `<td onClick>` on top of the row's handler. Removed (W6-shell-11).
- **One page title style.** `AdminPageHeader` uses Display M, the same as the seeker and employer portals. Titles and sidebar labels are now sentence case.
- **Employer document uploads** store the `employer-documents/<path>` key instead of the public URL, which the signing edge function can't sign. See BEFORE-FIRST-PUSH for rows already saved.
- Craft ratchet `transition-all` pin 4→1.

## Critique (impeccable, Operate mode) · P0 = 0
- **Keyboard:** every row that opens a drawer has a real button; Tab, Enter and Escape all work, and focus comes back.
- **State clarity:** every fetching admin surface has its four states.
- **Material:** cream ground, white cards, token type, no straw.
- **P1 still open:** at 390, the staging and analytics tables scroll sideways with no cue (W6-shell-15).
- **P2:** table filter state isn't in the URL (shell-16); skills has no category group header or right-aligned numbers (needs `align` and group rows in AdminTable).

## Deferred, with reasons
- Skills group header and number alignment: an AdminTable API change; Phase 4.
- Revenue pagination: the RPC has no limit or offset (backend gap, 0 rows today).
- `admin_get_system_alerts` returns no endpoint, so the briefing can't name the failed call (backend gap).
- The GST basis of listing fees isn't recorded anywhere.
- Drawers unmount on close, so the Sheet's slide-out never plays (minor).

## Motion
- Removed: `transition-all` on three AdminSidebar sites (now `transition-colors`); chart `transition` (now `transition-colors`).
- Added: none.

## Evidence
- Gate `w6`: tsc, lint, design-gate, contrast, vitest and build all exit 0 (`GATE exit=0`).
- `design:states`: 136 shots; the admin set is in `shots/after/wave-6/`.
- New tests: `wave6-A-shell` (12), `wave6-B-states` (14), `wave6-C-lists` (9), `wave6-D-leads` (12), `wave6-G-dialog-focus` (1, watched failing), `wave6-G-document-key` (2).
