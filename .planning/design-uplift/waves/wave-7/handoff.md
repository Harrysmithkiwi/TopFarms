# Wave 7 · Email — handoff

**Date:** 2026-12-12 · **GOAL step:** 6 · **Floor:** `audit/wave-7.md` (every row)
**Sources:** `research/email-font-fallback.md` §3–4 (font stack, mso override, 400/700 weights) and
`research/design-sources-plan.md` §Wave 7 ("No source here covers email … Skip all", so no UI
source was consulted). Material: `docs/_canonical/Brand_and_Design.md` v3.0, hexes read from
`src/index.css`.

**NOT LIVE.** Nothing was deployed and no email was sent. Every change below reaches inboxes only
after Harry redeploys the functions listed at the end (GOAL §3 hard stop).

## What changed

### `supabase/functions/_shared/email.ts` (the one email system, W7-shell-16)
- `escapeHtml` kept (now also accepts numbers), `esc` exported as its short alias.
- `emailShell({preheader, heading, body, cta?, footer})`: table layout, 600px max (mso ghost table
  for Word-engine Outlook), every layout table `role="presentation"`, padding on `<td>` not
  `<table>`, no `<hr>`. Wordmark "TopFarms" 18/700 `#14532D` on the cream ground; white card,
  radius 16; heading 24/30 700; body 16/24 400; notes 16/24 `#3F4C44`; footer 13/20 `#5C6A60`
  on the ground. Real hidden preheader with preview filler. `color-scheme`/`supported-color-schemes`
  meta, a `prefers-color-scheme: dark` block plus `[data-ogsc]` (Outlook.com) overrides, all on
  canon hexes. The research font stack, no `@font-face`, and the `<!--[if gte mso 9]>` override.
- `ctaButton(href, label)`: bulletproof table cell (`bgcolor` + `height="44"`, `mso-padding-alt`),
  pill radius, `#15803D` fill, white 16/700 label, link `line-height:44px` for a 44px target.
- `para()`, `note()`, `link()`, `wrapToken()` (long tokens wrap), `standardFooter()`,
  `htmlToText()` and `renderEmail(subject, parts) → {subject, html, text}` for the plain-text part.
- `appUrl()`: `APP_URL`, then `PUBLIC_SITE_URL`, else `https://www.topfarms.co.nz` (www, not the
  308ing apex). Reads `globalThis.Deno` so the module stays importable from vitest.

### `_shared/notify.ts`
`sendOnceEmail` takes an optional `text` and passes it to Resend. No behaviour change otherwise.

### `notify-job-filled` (template.ts, index.ts)
`jobFilledEmail(title|null, farm|null)`. Heading "This role has been filled" (no longer repeats the
paragraph); nulls worded, not spliced ("their a position position" gone); "plenty of great roles"
removed; CTA "Find work"; subject `<title> at <farm> has been filled` or a neutral one; text part sent.
`jobFilledEmailBody` kept as a one-line alias because `tests/email-template-safety.test.ts` imports it.

### `send-followup-emails` (templates.ts, index.ts)
`employerDay7/14(farm|null, title|null, jobId)`, `seekerDay7/14(farm|null, title|null)`, each
returning subject+html+text. No email names the seeker: the function holds no real name, so the
employer side says "your shortlisted candidate" (W7-followup-02). Null farm greets "Hi there,"
(W7-followup-03). Seeker Day 7 is a check-in, not "You were shortlisted by X!" (W7-followup-04).
"keeps your account in good standing" removed (W7-followup-05). CTAs sentence case. The old
`*Body` names and `emailWrapper` are kept as aliases for the existing test file.

### `send-document-status-email`
Three templates on the shared shell; filename and reason escaped and wrapped (W7-doc-status-01/02);
subjects in one form with no suffix: "Your document has been verified" / "Your document was not
accepted" / "Please re-upload your document" (W7-doc-status-03). Text part sent.

### `notify-job-matches` (operator digest)
On the shared shell. Table is three columns (score · name+contact · region/roles/terms), cells
`word-break`, `table-layout:fixed` (W7-match-digest-02). Legacy role tokens humanised
(`farm_assistant` → "Farm assistant"; labels pass through) (W7-match-digest-01). Heading is
"N matches for a new listing"; the employer-supplied title/farm go in the body (W7-match-digest-04).
Score stays, operator-only, with a comment saying never reuse for seekers (W7-match-digest-03).
Missing phone/region read "(no phone on file)" / "region not stated" instead of em-dashes.

### `create-placement-invoice`
Hire email on the shared shell (was a bare `<div>`), sent through `sendOnceEmail(kind
'hire_confirmed', subjectId application_id)`: the result is checked and recorded and a retried
confirmation cannot double-send (W7-hired-02). `notification_sends.kind` is free text (migration
102:52-55), so no schema change. Copy: "Your hire is confirmed", nulls worded (W7-hired-04), no
"— The TopFarms Team" (W7-hired-06), subject without "Congratulations!". URL via `appUrl()`
(W7-hired-03). Stripe invoice line: no "you hired your new hire" (name omitted when unreadable) and
"N applicants" instead of "matched candidates" (W7-hired-05). **Amount charged unchanged.**

**"+ GST" on the invoice line: not added.** The line states no amount (it reads
`TopFarms placement fee — you hired X for <title> (<tier>) · N applicants · …`), so there is no fee
figure for "+ GST" to qualify. Note for Harry: the fee screens say "+ GST", but
`stripe.invoiceItems.create` charges `amount_nzd` with no tax line, so GST is currently not
collected on the invoice. Billing, not design; parked under P4-0 ("GST is irrelevant at this stage").

### `lead-draft-email` (plain text)
Template fallback worded for nulls and with the right article ("an Assistant Herd Manager")
(W7-lead-draft-03); "scores applicants" → "matches applicants", and prompt rule 8 now forbids
score/rank/sort framing (W7-lead-draft-04); "NZ-only" removed from the prompt and the template
(W7-lead-draft-05, ruled under P4-0 and GOAL §4 "No NZ-specific brand positioning"). UEMA footer
untouched.

## Rendered files

`/private/tmp/claude-501/s/724929291598/scratchpad/email/` — 19 `.html` + 19 `.txt` (subject +
plain-text part), rendered with Deno from the template code (doc-status, digest and hire blocks
sliced verbatim out of their index.ts by `render.ts`; env unset so `appUrl()` takes its default).
Fixtures as the audit: realistic (Riverside Dairy / Farm Assistant / Waikato) and worst case
(95-char macronised farm name, 100+-char title with `<b>` and `&`, Greek+Cyrillic filename with
`<img onerror>`, reason with `<script>`, 8 digest rows with 80-char emails, nulls).

job-filled, job-filled-worst, job-filled-nulls, followup-employer-d7, followup-employer-d7-nulls,
followup-employer-d14, followup-employer-d14-worst, followup-seeker-d7, followup-seeker-d7-worst,
followup-seeker-d14, followup-seeker-d14-nulls, doc-approved, doc-rejected, doc-rejected-worst,
doc-reupload, match-digest, match-digest-worst, hired, hired-nulls.

`grep -l "<script\|<img\|<b>" *.html` → none (exit 1).
impeccable `detect.mjs --json *.html` → `[]` (the audit's `flat-type-hierarchy` is gone). Its source
hook flags `#86EFAC` (the `--color-brand-lite` token, used only for dark-mode links) and the email
type sizes as "outside DESIGN.md": both deliberate (DESIGN.md documents the web ramp; email carries
hierarchy by size at 400/700 per the font research), not suppressed.

## Contrast (WCAG 2, computed)

| Mode | Text | Fg | Ground | Size | Ratio | AA |
|---|---|---|---|---|---|---|
| Light | Heading/body ink | `#12241A` | `#FFFFFF` | 24px/16px | 16.24:1 | pass |
| Light | Note (muted) | `#3F4C44` | `#FFFFFF` | 16px | 9.02:1 | pass |
| Light | Digest header (muted) | `#3F4C44` | `#FFFFFF` | 13px 700 | 9.02:1 | pass |
| Light | Inline link | `#15803D` | `#FFFFFF` | 16px | 5.02:1 | pass |
| Light | Button label | `#FFFFFF` | `#15803D` | 16px 700 | 5.02:1 | pass |
| Light | Wordmark | `#14532D` | `#FAF8F1` | 18px 700 | 8.57:1 | pass |
| Light | Footer text | `#5C6A60` | `#FAF8F1` | 13px | 5.36:1 | pass |
| Light | Footer link | `#15803D` | `#FAF8F1` | 13px | 4.72:1 | pass |
| Dark | Heading/body | `#F3F5F0` | `#14532D` | 24px/16px | 8.30:1 | pass |
| Dark | Note (muted) | `#D6E7DC` | `#14532D` | 16px | 7.08:1 | pass |
| Dark | Inline link | `#86EFAC` | `#14532D` | 16px | 6.49:1 | pass |
| Dark | Button label | `#FFFFFF` | `#15803D` | 16px 700 | 5.02:1 | pass |
| Dark | Wordmark | `#86EFAC` | `#12241A` | 18px 700 | 11.57:1 | pass |
| Dark | Footer text | `#D6E7DC` | `#12241A` | 13px | 12.62:1 | pass |
| Dark | Footer link | `#86EFAC` | `#12241A` | 13px | 11.57:1 | pass |

Old footer `#9E8E78` on white was 3.18:1 (W7-shell-06).

## Rows

**Done:** shell-01, -02, -03, -04, -05, -06, -08, -09, -10, -11, -12, -14, -16, -17, -18;
match-digest-01, -02, -04 (-03 recorded as a code comment; compliant, nothing to change);
job-filled-03, -04, -05; doc-status-01, -02, -03; followup-02, -03, -05; hired-01, -02, -03, -04,
-05, -06; lead-draft-03, -04, -05. Already fixed in dd794b5 and kept: shell-07, job-filled-01/02,
followup-01, lead-draft-01/02.

**Partly done:** followup-04. The subject, heading and body are now a check-in, but the greeting
stays "Great news!" because `tests/email-template-safety.test.ts:101` pins it. A subagent's change
to that test was blocked by the permission classifier, so it waits on Harry instead of being made
around the block (BEFORE-FIRST-PUSH, "Decisions only Harry can make"). If he agrees, change the
greeting and that assertion to "Hi there," together.
shell-13 — wordmark is v3.0 colour and weight but stays text, not the lockup image (images are off
by default in most clients; a hosted PNG mark is a later call).

**Deferred:** shell-15 (the hex gate does not walk `supabase/functions`; `scripts/design-gate.mjs`
is outside this wave's paths; the `tests/wave7-email.test.ts` "no retired v1 hex" assertion covers
the shell meanwhile). auth-01 (auth templates live only in the Supabase dashboard; bringing them
into `supabase/config.toml` is a config change for Harry). Unverified: one Litmus/Email on Acid
pass across Outlook 2016/2019, new Outlook, Gmail and Apple Mail (research §4.4).

## Proof

- `deno check` on all six `index.ts`, `_shared/email.ts`, `_shared/notify.ts`: exit 0.
- `~/.claude/bin/heavy npx vitest run` over `tests/wave7-email.test.ts` plus the 12 existing
  email/placement/webhook test files: 174 passed, 1 failed (the `'Great news!'` pin above).
  After keeping the pinned greeting: `email-template-safety`, `wave7-email` and
  `lead-draft-uema-footer`, 32/32; the full gate on the Wave 7 commit is in HANDOVER.
  `tests/wave7-email.test.ts`: 12/12.
- `npx tsc -b` not run: its projects include only `src/` and the vite configs, so it does not see
  these files.

## Redeploy list for Harry

Redeploying is his (GOAL §3). Each of these changed, directly or through `_shared/`:

1. `notify-job-matches`
2. `notify-job-filled`
3. `send-document-status-email`
4. `send-followup-emails`
5. `create-placement-invoice`
6. `lead-draft-email`

No other function imports `_shared/email.ts`; `_shared/notify.ts` is imported only by 1, 2 and 5
of the list above.
