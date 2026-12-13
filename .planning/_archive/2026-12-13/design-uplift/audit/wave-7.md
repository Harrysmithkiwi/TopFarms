# Wave 7 — Email audit

**Wave:** 7 (Email) · **Date:** 2026-12-09 · **Canon:** Brand_and_Design.md v3.0, `src/index.css`, DECISIONS D1 (email is inside the one system)

**Surfaces (as "screens"):**
1. `shell` — the HTML wrapper, CTA button and send path shared by every HTML email (duplicated per function)
2. `match-digest` — notify-job-matches, operator-only digest
3. `job-filled` — notify-job-filled, to seekers
4. `doc-status` — send-document-status-email, three templates to seekers (approved / rejected / re-upload)
5. `followup` — send-followup-emails, Day 7 + Day 14 to employer and to seeker
6. `hired` — create-placement-invoice, seeker hire email (and the Stripe invoice line)
7. `lead-draft` — lead-draft-email, plain-text founder outreach draft (stored, sent by hand)
8. `auth` — Supabase auth emails (confirm, reset, magic link)

**Skills run:** impeccable `audit` (detector run on rendered HTML) + `critique` (judged by hand; no snapshot persisted) · web-design-guidelines (bundled rules, applied to the email HTML) · emil break-ui Phases 1–2 (code reading, plus worst-case fixtures, see below) · gstack-design-review **not run**: no screenshots exist for this wave, and Phases 1–6 need them.

**How the emails were seen:** each HTML-building function was copied verbatim (`sed` line ranges, Deno env stubbed) into `/private/tmp/claude-501/s/934493405659/scratchpad/email-render/` and rendered with Node's type stripping into 17 `.html` files plus `leaddraft-worst.txt`. Fixtures: a realistic one (Riverside Dairy / Farm Assistant / Waikato) and a worst case (a 95-char macronised farm name, a 100-char job title, Greek+Cyrillic filename with `<img>`, admin reason with `<script>`, 8 match rows, null optional fields). No function was invoked and no mail was sent.

**Uncaptured:** no screenshots of any kind. Chrome processes were already running, so per brief no browser screenshot was taken; findings are from source and rendered HTML. `auth` templates are not in the repo (no `supabase/templates/`, no `[auth.email.template]` in `supabase/config.toml`), so they were not audited; see W7-auth-01.

**Detector (impeccable `detect.mjs`):** `flat-type-hierarchy` on every template (12/13/14/16/20px). Recorded once, in `shell`.

**Contrast (computed, WCAG relative luminance):** `#9E8E78` on white **3.18:1** (fails AA for the 12–13px footer) · `#6B5D4A` on white 6.38:1 · white on `#2D5016` 9.25:1 · `#1A1208` on white 18.52:1. For comparison the live tokens: white on `#15803D` 5.02:1, `#3F4C44` on white 9.02:1.

**Provenance of the email hexes:** none of the six is in `src/index.css`. All six are the retired v1 palette, verified in `_archive/2026-06-20/docs/design-system.md:29-39`: `#2D5016` moss, `#F7F2E8` cream, `#EEE8DC` fog, `#1A1208` ink, `#6B5D4A` mid, `#9E8E78` light. Brand_and_Design.md:41 retires that palette ("No-Brown"), and :169 retires DM Sans by name.

---


> **Verification status (orchestrator, 2026-12-09).** Every row was written by an audit subagent and is **reported**. Rows marked **verified** were opened at the cited `file:line` by the orchestrator and hold. The rest are verified at `file:line` when Phase 3's `/to-spec` promotes them into a ticket; a row that fails that check is struck from the spec, not built.

## shell — shared wrapper, CTA, send path

The wrapper is copy-pasted into four functions (`send-document-status-email/index.ts:94-99` says the duplication is deliberate). `create-placement-invoice` builds its own inline `<div>`. Each finding cites every copy.

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W7-shell-01 | Every email uses the **retired v1 palette**: ground `#F7F2E8`, wordmark/CTA/link `#2D5016`, ink `#1A1208`, muted `#6B5D4A`, footer `#9E8E78`, divider `#EEE8DC`. None of them is a live token. Map them to v3.0: ground `#FAF8F1`, CTA `#15803D` (hover/dark `#14532D`), ink `#12241A`, muted `#3F4C44`, subtle `#5C6A60`, divider `#DFDCCF`. | notify-job-matches/index.ts:42-52; notify-job-filled/index.ts:38-48; send-document-status-email/index.ts:109-119; send-followup-emails/index.ts:52-62; create-placement-invoice/index.ts:389-404 | impeccable-audit, impeccable-critique | P1 | reported |
| W7-shell-02 | `font-family:DM Sans,-apple-system,Helvetica Neue,sans-serif`. DM Sans is on the retired list (Brand_and_Design.md:169) and is never loaded, so every client falls through. Research recommends `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif`, no Satoshi `@font-face`, and an `<!--[if gte mso 9]>` override in `<head>` (`.planning/design-uplift/research/email-font-fallback.md` §3–4). | notify-job-matches/index.ts:42; notify-job-filled/index.ts:38; send-document-status-email/index.ts:109; send-followup-emails/index.ts:52; create-placement-invoice/index.ts:389 | impeccable-audit | P1 | reported |
| W7-shell-03 | `font-weight:600` on the wordmark, headings and buttons. Canon has no 600, and research §4.3 maps email to 400/700 only: Word-engine Outlook renders 600 as bold, Yahoo accepts only hundreds values. Should be 700. | notify-job-filled/index.ts:45,63,73; send-document-status-email/index.ts:116,134,143; send-followup-emails/index.ts:59,77,89; notify-job-matches/index.ts:49,91,100,118; create-placement-invoice/index.ts:391,400 | impeccable-audit | P2 | reported |
| W7-shell-04 | The CTA has `border-radius:8px`. v3.0 buttons are pill. | notify-job-filled/index.ts:63; send-document-status-email/index.ts:134; send-followup-emails/index.ts:77; notify-job-matches/index.ts:118; create-placement-invoice/index.ts:400 | impeccable-audit | P1 | reported |
| W7-shell-05 | The CTA is not bulletproof: it is a padded inline-block `<a>`. Word-engine Outlook ignores padding and radius on `<a>`, so the button collapses to a bare green-on-green text link. It needs a table-cell button (`bgcolor` on the `<td>`) or VML. | notify-job-filled/index.ts:63; send-document-status-email/index.ts:134; send-followup-emails/index.ts:77; notify-job-matches/index.ts:118; create-placement-invoice/index.ts:399-402 | web-design-guidelines | P1 | reported |
| W7-shell-06 | The footer text `#9E8E78` at 12px on white is **3.18:1**, which fails WCAG AA 4.5:1. The hire email repeats it at 13px. | notify-job-filled/index.ts:48; send-document-status-email/index.ts:119; send-followup-emails/index.ts:62; notify-job-matches/index.ts:52; create-placement-invoice/index.ts:403-404 | impeccable-audit, web-design-guidelines | P1 | reported |
| W7-shell-07 | **No interpolated value is HTML-escaped.** `farm_name` and `title` are employer-controlled and go raw into seekers' inboxes. Seeker names and contacts go raw into the operator digest. The admin's rejection reason and the seeker's filename go raw too. The worst-case render carries a live `<img src=x>` and `<script>` through, which allows markup injection and phishing-link injection into mail sent from hello@. | notify-job-filled/index.ts:74,78-79; send-followup-emails/index.ts:89-92,132-135; send-document-status-email/index.ts:145,165,168; notify-job-matches/index.ts:92-94,101; create-placement-invoice/index.ts:394 | break-ui | P0 | fixed dd794b5 |
| W7-shell-08 | No plain-text part. The Resend payload sends `html` only, which costs deliverability and accessibility for text-only clients. | _shared/notify.ts:123; send-document-status-email/index.ts:83; send-followup-emails/index.ts:30; create-placement-invoice/index.ts:384-387 | web-design-guidelines | P2 | reported |
| W7-shell-09 | Layout tables lack `role="presentation"`, so screen readers announce a 1×1 table around every email. The digest's data table is the one table that should keep table semantics. | notify-job-matches/index.ts:43,46; notify-job-filled/index.ts:39,42; send-document-status-email/index.ts:110,113; send-followup-emails/index.ts:53,56 | web-design-guidelines | P2 | reported |
| W7-shell-10 | No dark-mode handling: no `color-scheme` / `supported-color-schemes` meta and no `prefers-color-scheme` block. Gmail and Outlook will auto-invert the cream ground and the green wordmark unpredictably. | notify-job-filled/index.ts:33-37 (same `<head>` at notify-job-matches:37-41, send-document-status-email:104-108, send-followup-emails:47-51); create-placement-invoice has no `<head>` | web-design-guidelines | P2 | reported |
| W7-shell-11 | No hidden preheader, so the inbox preview shows "TopFarms" followed by the heading. | notify-job-filled/index.ts:38-45 (same pattern in the other three wrappers) | impeccable-critique | P3 | reported |
| W7-shell-12 | Flat type scale: 12/13/14/16/20px with no display step. The heading is 20px/600 and barely separates from the 16px wordmark. | notify-job-filled/index.ts:45,73 | impeccable-audit (detector `flat-type-hierarchy`) | P2 | reported |
| W7-shell-13 | The brand is plain `<p>` text, "TopFarms" in moss. There is no mark, and the wordmark is not the Brand_and_Design lockup. | notify-job-filled/index.ts:45; send-document-status-email/index.ts:116; send-followup-emails/index.ts:59; notify-job-matches/index.ts:49; create-placement-invoice/index.ts:391 | impeccable-critique | P3 | reported |
| W7-shell-14 | Padding on `<table>` (`padding:40px 16px`) is ignored by Word-engine Outlook. The `<hr>` divider also renders inconsistently there. | notify-job-filled/index.ts:39,47 (same at notify-job-matches:43,51; send-document-status-email:110,118; send-followup-emails:53,61) | web-design-guidelines | P3 | reported |
| W7-shell-15 | The hex gate does not see email. `scripts/design-gate.mjs` walks `src/` only, so the retired hexes in `supabase/functions` are invisible to the "every hex outside index.css is a bug" rule. Email needs either a sanctioned email-palette exception or its own gate. | scripts/design-gate.mjs:88 | impeccable-audit | P1 | reported |
| W7-shell-16 | The wrapper is duplicated four times with drifting footers. `_shared/` already exists and `notify.ts` is imported from it (`notify-job-filled/index.ts:2`), so the claim in `send-document-status-email/index.ts:96-98` that functions cannot share modules is false. One shared `email.ts` would carry the v3.0 port. | send-document-status-email/index.ts:96-98; notify-job-filled/index.ts:2 | impeccable-critique | P2 | reported |
| W7-shell-17 | `APP_URL` defaults to the apex `https://topfarms.co.nz`. Prod is www and the apex returns a 308, so every CTA takes an extra redirect hop. | notify-job-filled/index.ts:9; notify-job-matches/index.ts:9; send-document-status-email/index.ts:57; send-followup-emails/index.ts:10 | break-ui | P3 | reported |
| W7-shell-18 | Button labels mix cases: Title Case ("Browse Open Roles", "View Applicants", "View My Applications", "View Your Dashboard") sits beside sentence case ("View my documents", "Upload again"). | notify-job-filled/index.ts:86; send-followup-emails/index.ts:99,123,142,161; create-placement-invoice/index.ts:401; send-document-status-email/index.ts:152,195 | impeccable-critique | P3 | reported |

## match-digest — notify-job-matches (operator only)

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W7-match-digest-01 | The Roles column prints raw DB tokens ("farm_assistant, herd_manager"). Terms were mapped to readable labels (line 255-260) but roles were not. | notify-job-matches/index.ts:252 | break-ui | P2 | reported |
| W7-match-digest-02 | A 4-column table at 560px with no `word-break` overflows sideways on phones. A long unbroken email address (fixture: 90 chars) forces horizontal scroll. Up to 100 rows (line 181) produce a very long mail. | notify-job-matches/index.ts:93,108-116,181 | break-ui | P2 | reported |
| W7-match-digest-03 | The numeric score is shown. This is **compliant**: the recipient is the operator (line 14, 271), not a worker. Recorded so a later port does not reuse this body for seekers. | notify-job-matches/index.ts:91,110,271 | impeccable-critique | P3 | reported |
| W7-match-digest-04 | The h2 interpolates the job title and farm name unbounded. The worst-case heading runs to about 210 chars across 5+ lines at 20px. | notify-job-matches/index.ts:100-102 | break-ui | P3 | reported |

## job-filled — notify-job-filled (seekers)

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W7-job-filled-01 | The greeting renders **"Hi Seeker from Waikato,"**. A placeholder label is used as the person's name, or "Hi Job seeker," when the region is null. | notify-job-filled/index.ts:203,76 | break-ui, impeccable-critique | P0 | fixed dd794b5 |
| W7-job-filled-02 | The CTA reads "Browse Open Roles". The only action label for this intent is **"Find work"**. | notify-job-filled/index.ts:86 | impeccable-critique | P0 | fixed dd794b5 |
| W7-job-filled-03 | "There are plenty of great farm roles still available" is an unsupported claim while the board holds very few live listings. | notify-job-filled/index.ts:82 | impeccable-critique | P1 | reported |
| W7-job-filled-04 | The h2 "X has filled their Y position" duplicates the next paragraph almost word for word. With the worst-case strings the same 200 chars appear twice. | notify-job-filled/index.ts:73-79 | impeccable-critique, break-ui | P3 | reported |
| W7-job-filled-05 | With no employer row, the fallback "The employer" yields "The employer has filled their a position position". The `'a position'` fallback (line 145) is doubled by the template's "position". | notify-job-filled/index.ts:145,153,74 | break-ui | P2 | reported |

## doc-status — send-document-status-email (seekers)

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W7-doc-status-01 | The filename is printed raw in `<strong>`. A long filename with no spaces (fixture: 70+ chars, mixed scripts) cannot wrap and pushes the 560px card wider on mobile. It is also unescaped (W7-shell-07). | send-document-status-email/index.ts:145,165,187 | break-ui | P2 | reported |
| W7-doc-status-02 | The admin's rejection reason is inserted unescaped and unbounded. A long single token overflows the card. | send-document-status-email/index.ts:168 | break-ui | P2 | reported |
| W7-doc-status-03 | Subjects are inconsistent: the approved and re-upload subjects end "— TopFarms", the rejected one does not. | send-document-status-email/index.ts:156,178,199 | impeccable-critique | P3 | reported |

## followup — send-followup-emails (employer + seeker)

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W7-followup-01 | Seeker emails greet **"Great news, Seeker from Waikato!"** and "Hi Seeker from Waikato,". The placeholder is used as the name, as in W7-job-filled-01. | send-followup-emails/index.ts:361,133,152 | break-ui, impeccable-critique | P0 | fixed dd794b5 |
| W7-followup-02 | The employer subject and heading read "How's it going with Seeker from Waikato?" about a candidate the employer shortlisted and holds contact details for. With a null region it reads "How's it going with Your shortlisted candidate?". | send-followup-emails/index.ts:220,89,361 | break-ui | P1 | reported |
| W7-followup-03 | The employer greeting falls back to **"Hi Your farm,"** when `farm_name` is null. | send-followup-emails/index.ts:362,90,114 | break-ui | P1 | reported |
| W7-followup-04 | The seeker's Day 7 email announces "You were shortlisted by X!" as news seven days after the shortlist. The subject repeats it (line 221). | send-followup-emails/index.ts:132,221 | impeccable-critique | P2 | reported |
| W7-followup-05 | The Day 14 employer copy "keeps your account in good standing" implies a sanction that no code or canon defines. | send-followup-emails/index.ts:119 | impeccable-critique | P2 | reported |

## hired — create-placement-invoice (seeker email + Stripe line)

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W7-hired-01 | The email is a bare `<div>` fragment: no doctype, `<html lang>`, `<head>`, charset, viewport, or table layout. Outlook ignores `max-width` on a div, so the card goes full width. | create-placement-invoice/index.ts:388-407 | web-design-guidelines | P1 | reported |
| W7-hired-02 | `res.ok` is never checked. A Resend 4xx/5xx still logs "Seeker hire notification sent". There is no `sendOnceEmail` claim, so a retried confirmation can double-send. | create-placement-invoice/index.ts:378-410 | break-ui | P1 | reported |
| W7-hired-03 | This function reads `PUBLIC_SITE_URL`; every other email function reads `APP_URL`. | create-placement-invoice/index.ts:377 | break-ui | P3 | reported |
| W7-hired-04 | With null data the copy reads "**The employer** has confirmed your hire for the **position** role". | create-placement-invoice/index.ts:394 | break-ui | P2 | reported |
| W7-hired-05 | The Stripe invoice line reads "you hired **your new hire** for…" whenever the seeker's email local part is non-Latin, numeric or missing (verified: `021user@`, `ΔΗΜΗΤΡΗΣ@`, null all return "your new hire"). The same line calls every applicant a "matched candidate", although the count is all applications, not matches. | create-placement-invoice/index.ts:21,204,216-217 | break-ui, impeccable-critique | P2 | reported |
| W7-hired-06 | The sign-off is "— The TopFarms Team". No other transactional email signs off, so voice is inconsistent across the set. | create-placement-invoice/index.ts:404 | impeccable-critique | P3 | reported |

## lead-draft — lead-draft-email (plain text, admin sends by hand)

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W7-lead-draft-01 | **The template fallback omits the legally required footer.** The prompt makes the two UEMA lines (sender identity + "Not interested? Reply 'no thanks'…") non-negotiable (lines 49-55). `templateDraft`, used whenever there is no API key or Claude fails, ends at "Harry / topfarms.co.nz" (verified in `leaddraft-worst.txt`). | lead-draft-email/index.ts:94-110 vs :49-55 | break-ui | P0 | fixed dd794b5 |
| W7-lead-draft-02 | The Claude output is stored without checking that the mandated footer is present. A model that drops it produces a non-compliant draft silently. | lead-draft-email/index.ts:161-163 | break-ui | P1 | fixed dd794b5 |
| W7-lead-draft-03 | Fallback with nulls reads "Saw you're after a role at your farm down in your area" and "hunting for your area farm work". With a role it reads "a Assistant Herd Manager", with the wrong article. | lead-draft-email/index.ts:88-91,97,104 | break-ui | P2 | reported |
| W7-lead-draft-04 | The copy says TopFarms "scores applicants". Canon frames this as matching ("matched, never sorted"; credit the engine), so a score framing goes to farmers. | lead-draft-email/index.ts:100,45 | impeccable-critique | P2 | reported |
| W7-lead-draft-05 | "NZ-only site" positioning appears in the founder voice. It is a one-to-one founder email, not the landing page, but the brief's rule bars NZ-specific brand positioning. Flagged for the operator to rule on. | lead-draft-email/index.ts:99,32 | impeccable-critique | P3 | reported |

## auth — Supabase auth email templates (uncaptured)

| ID | Finding | file:line | Source | Severity | Status |
|---|---|---|---|---|---|
| W7-auth-01 | The auth emails (confirm sign-up, reset, magic link) are not in the repo: there is no `supabase/templates/` and no `[auth.email.template.*]` in config.toml. They live only in the Supabase dashboard, so D1's "email is in the system" cannot be audited, versioned or gated. These are the first emails every user receives. | supabase/config.toml (no auth template section; sections at :5,17,25,32,36,40,53,64,81,91,104,107) | impeccable-audit | P1 | reported |

---

## Cross-screen themes

- Email is still wearing the **v1 brand**: moss, cream, brown ink, DM Sans. It was missed by v2.0, v2.1 and v3.0 because the hex gate walks only `src/`.
- **No escaping anywhere.** Employer- and seeker-controlled strings reach other people's inboxes as raw HTML. One `esc()` in a shared helper fixes every template.
- **Placeholder-as-name.** "Seeker from {region}" is used as a greeting in two functions, on both the employer and the seeker side.
- **Four copies of one wrapper**, plus a fifth hand-rolled one. Footers, button labels and subject suffixes have drifted. `_shared/` already works, so one `email.ts` is the v3.0 port path.
- **No email client hardening:** no bulletproof button, no `role="presentation"`, no dark-mode meta, no preheader, no plain-text part.
- **Copy rules:** "Browse Open Roles" breaks the Find work rule. "Plenty of great roles" is an unsupported claim. "Scores applicants" in outreach is a score framing.
- **Delivery integrity is uneven.** notify-job-matches and notify-job-filled go through `sendOnceEmail`. send-followup-emails, send-document-status-email and create-placement-invoice do not, and create-placement-invoice does not even check `res.ok`.
- **Auth email is outside version control**, so it is outside the system.

## Owed items touched

- **Email clients ignore web fonts (Wave 7):** confirmed. Today's stack leads with the retired DM Sans. Port to the research stack plus the mso override, with weights limited to 400/700 (`research/email-font-fallback.md` §4). Satoshi 900 display maps to 700 in email.
- **369 font-semibold sites render 700:** the email equivalent is inline `font-weight:600` at 20 sites (W7-shell-03).
- **Buttons are pill in v3.0:** email CTAs are 8px (W7-shell-04).
- **`--color-border` on cream 1.16:1:** not touched. Email uses its own `#EEE8DC` divider, which should become `#DFDCCF`.
