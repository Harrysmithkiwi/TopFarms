# L-24 seeker job-alert email: copy edit pass

Drafted 2026-12-16 for Harry's review. Ticket L-24 (Q48, Q55, Q29, Q47). Skills: `marketing-skills:emails`, then `marketing-skills:copy-editing` (mode B: a real voice, so restore and tighten, don't rewrite).
This is a proposal only. No code is changed. Line numbers are on branch `docs/marketing-m0`.

Files read: `supabase/functions/_shared/seekerAlerts.ts` (the email, lines 209 to 236; the unsubscribe replies, 156 to 196), `_shared/email.ts` (the shell and the plain-text conversion), `_shared/notify.ts` (the send), `alert-unsubscribe/index.ts`, `src/pages/alerts/AlertUnsubscribe.tsx` (the page the link opens), the consent checkbox in `src/pages/onboarding/steps/SeekerStep6Visa.tsx:98` and the profile toggle in `src/pages/dashboard/seeker/SeekerProfile.tsx:616-617`.

## 1. Decision for Harry first: does the email show the band word?

The two rules disagree, and this pass can't settle it.

- **Q48 and the L-24 row in the map** say the email shows the band word and never a number. That is what the code does: `seekerAlerts.ts:225` (preheader) and `:229` (body) send "Strong match" or "Good match" to the seeker.
- **`STRATEGY.md` (approved 2026-12-15, after Q48)** says a worker never sees a number *or a band* for themselves, and lists "shows a worker their own score or band" among the changes to resist. The glossary in `.agents/product-marketing.md` says the same.

The conflict is wider than this email. The seeker dashboard and job pages also show seekers "Strong match" (tests pin it: `tests/wave4-C-seeker-dashboard.test.tsx:158`, `tests/new-matches-indicator.test.tsx:148`, `tests/match-numbers-hidden-from-seekers.test.tsx:70` and others). Whatever Harry rules should apply to all of them, so this pass doesn't try to fix the email alone.

Both variants are written out below, and every other edit works under either.

- **Variant A (keep Q48):** the band word stays in the body only. It comes out of the preheader, because on Android the preheader shows in the notification on the lock screen.
- **Variant B (follow the vision):** no band word. "Matches your profile" carries the reason. This is my recommendation, because the vision is the later and binding ruling. It needs one test line changed (section 5).

## 2. The email as the code produces it today

Rendered by calling `jobAlertEmail()` with a stubbed `Deno.env` (scratch script, not committed). Placeholders stand in for real values.

| Part | Today |
| --- | --- |
| Subject (`:224`) | `A new job matches you: [Job title] at [Farm name]` (53 characters with "Relief milker" and a short farm name) |
| Preheader (`:225`) | `Strong match: [Job title] at [Farm name] in [Region].` |
| Heading (`:226`) | `A new job matches you` |
| Greeting (`:228`) | `Hi [first name],` or `Hi there,` |
| Body (`:229`) | `[Job title] at [Farm name] in [Region] has just gone live, and it's a Strong match for you.` |
| Note (`:230`) | `Have a look and apply if it suits.` |
| Button (`:231`) | `Find work`, linking to `/jobs/[id]` |
| Footer (`:233-234`) | `You get these emails because you asked TopFarms to tell you when a new job matches you. Unsubscribe from job alerts` |

With no title and no farm name (`:221-222` fallbacks), the subject reads `A new job matches you: A new job at a farm` and the body reads `A new job at a farm has just gone live`.

Plain text today, for the same job:

```
A new job matches you

Hi [first name],

Relief milker at [Farm name] in [Region] has just gone live, and it's a Strong match for you.

Have a look and apply if it suits.

Find work: https://www.topfarms.co.nz/jobs/[id]

--
You get these emails because you asked TopFarms to tell you when a new job matches you. Unsubscribe from job alerts (https://www.topfarms.co.nz/alerts/unsubscribe?token=v1...)
```

## 3. Keep these, with the reason

- **"Have a look and apply if it suits." (`:230`)** Plain, Kiwi, no pressure. It is the best line in the email.
- **The "Find work" button (`:231`).** It is the only seeker action label allowed. The plain text gives `Find work: <link>`, which reads fine.
- **The heading "A new job matches you" (`:226`).** It says what the email is in five words, and on a 360px screen it fits on one line at 24px.
- **The footer reason (`:233`).** It matches the consent wording the seeker agreed to ("Email me when a new job matches me", `SeekerStep6Visa.tsx:98`, and the profile toggle). Someone who has forgotten ticking the box will recognise it.
- **"Unsubscribe from job alerts" (`:234`).** It is the word people look for at the bottom of an email. The page it opens then asks "Stop job alert emails?", which is fine for a confirm step.
- **Length.** About 45 words in the body, inside the 50 to 125 word range for a transactional email. Don't add to it.
- **No counts, no invented facts, nothing about money.** Nothing implies the worker pays. Consent is checked in code (`:36-44`). Q55 holds: only a job's first activation sends (`:54-58`).

## 4. Proposed edits

### E1. Subject: lead with the job, keep the band out (`:224`)

The Gmail inbox list on a small Android phone shows about the first 30 to 40 characters. Today those are all the fixed prefix ("A new job matches you: Reli..."), so the one fact that differs between emails gets cut off.

Before (`seekerAlerts.ts:224`):
```
A new job matches you: ${title} at ${farm}
```
After (both variants):
```
${title}${at} matches you
```
Example: `Relief milker at [Farm name] matches you`. With no title and no farm name: `A new job matches you`.
The test at `tests/l24-seeker-job-alert.test.ts:185` (`subject` contains the fixture title and farm name) still passes.

### E2. Null fallbacks: drop "a farm" (`:221-223`)

`'a farm'` creates "A new job at a farm", and TopFarms also covers orchards, vineyards, forests and marine farms. Leave the phrase out when the name is missing.

Before (`:221-223`):
```ts
const title = a.jobTitle ?? 'A new job'
const farm = a.farmName ?? 'a farm'
const where = a.region ? ` in ${a.region}` : ''
```
After:
```ts
const title = a.jobTitle?.trim() || 'A new job'
const at = a.farmName?.trim() ? ` at ${a.farmName.trim()}` : ''
const where = a.region ? ` in ${a.region}` : ''
```
In the body, `<strong>${esc(farm)}</strong>` then becomes `${a.farmName ? ` at <strong>${esc(a.farmName)}</strong>` : ''}`. The plain-text subject and preheader use `at` unescaped, as now.

### E3. Body: "has just gone live" can be false (`:229`)

`retryDeferredAlerts` (`:383`) sends alerts the daily budget held back up to 7 days later (`DEFERRED_WINDOW_DAYS`, `:368`). "Has just gone live" is then wrong. "Gone live" is also software talk. "New on TopFarms" stays true on day 7 and names the sender.

Before (`:229`):
```
<strong>${title}</strong> at <strong>${farm}</strong>${where} has just gone live, and it's a <strong>${band}</strong> for you.
```
After, Variant A (band word kept):
```
<strong>${title}</strong>${at}${where} is new on TopFarms, and it's a <strong>${band}</strong> for you.
```
After, Variant B (no band):
```
<strong>${title}</strong>${at}${where} is new on TopFarms and matches your profile.
```
Rendered B: "**Relief milker** at **[Farm name]** in [Region] is new on TopFarms and matches your profile." On a 360px screen that is four lines where today's sentence is five, and it has two bold runs instead of three.

### E4. Preheader: stop repeating the subject, and keep the band off the lock screen (`:225`)

The preheader repeats the subject's title and farm, which wastes the second line in the inbox. It also puts the band word into Android's notification text, where anyone near the phone can read it. Give it the region and the next step instead.

Before (`:225`):
```
${band}: ${title} at ${farm}${where}.
```
After (both variants):
```
${a.region ? `In ${a.region}. ` : ''}Have a look and apply if it suits.
```
Example: `In Canterbury. Have a look and apply if it suits.` The note line in the body stays as it is. The preheader is hidden in the HTML (`email.ts:133`) and not in the plain text, so the repeat is never seen twice.

### E5. Unsubscribe replies: say "profile" the way the page does (`:167`, `:175`)

The unsubscribe page says "from your profile" (`AlertUnsubscribe.tsx:43`, `:54-55`), and the toggle lives under "Job alerts" on the profile page. The function's replies say "profile settings", which is a screen that doesn't exist. The page shows its own copy, so these strings only reach someone who calls the function directly. It is a small fix, made for consistency.

Before (`:167`):
```
This unsubscribe link is not valid. You can turn job alerts off in your TopFarms profile settings.
```
After:
```
This unsubscribe link is not valid. You can turn job alerts off under Job alerts in your TopFarms profile.
```
Before (`:175`):
```
You're unsubscribed. TopFarms won't email you when a new job matches you.\n\nChanged your mind? Turn job alerts back on in your profile settings at ${appUrl()}.
```
After:
```
You're unsubscribed. TopFarms won't email you when a new job matches you.\n\nChanged your mind? Turn job alerts back on under Job alerts in your profile at ${appUrl()}.
```
Leave `:163` and `:193` as they are. They read clearly and don't name a screen.

### Not changed, and why

- **Greeting `Hi there,` (`:228`).** It is fine as the fallback.
- **The footer wording.** See section 3. One option, which I don't recommend: link text "Stop job alert emails", to match the page button word for word. "Unsubscribe" is the word readers scan for, so it stays.
- **Band capitalisation, "Strong match" (Variant A).** It stays capitalised, because it is the label `MatchBand` renders in the app.

## 5. Tests these edits touch

Checked with `git grep -n "A new job matches you\|Unsubscribe from job alerts\|has just gone live\|profile settings" -- tests`:

- `tests/l24-seeker-job-alert.test.ts:184`, `expect(text).toContain('Strong match')`. This holds under Variant A and fails under Variant B. Under B, replace it with `expect(text).not.toMatch(/Strong match|Good match/)`, so the test guards the vision rule instead.
- `tests/l24-seeker-job-alert.test.ts:185` (subject contains the title and farm) still passes after E1.
- `tests/l24-seeker-job-alert.test.ts:192-193` (no scoring words; `Find work:` in the text) still pass.
- `tests/email-budget.test.ts:84` uses `'A new job matches you'` as a fixture subject string only, so it doesn't depend on the template.
- Nothing pins "has just gone live" or "profile settings" in the function replies.

## 6. Plain text against HTML

They match. Both come from one set of parts (`renderEmail`, `email.ts:193-197`), and the render in section 2 shows the same heading, greeting, body, note, button and footer, in the same order. The plain text differs in three ways, all expected:

1. The preheader is not in the plain text. That is correct, because it is preview text.
2. The bold is lost.
3. The links are written out as `Find work: <url>` and `Unsubscribe from job alerts (<url>)`.

The TopFarms wordmark at the top of the HTML has no plain-text line, but the From name (`TopFarms <hello@topfarms.co.nz>`, `notify.ts:120`) covers it. The edits above keep the two versions in step, because they change only the parts both are built from.

## 7. Small Android screen

Rendered in Chrome at 360 by 740, in light and in dark (`prefers-color-scheme`), with a deliberately long title and farm name: "Assistant Herd Manager, 900-cow rotary" at a four-word farm name.

- **Nothing scrolls sideways.** The page measured 360px wide, the long title and farm name wrapped cleanly inside the card, and the heading stayed on one line.
- **Both themes read well.** Dark mode swaps to the dark palette, and the white-on-green button stays legible.
- **The button is 132 by 44px**, a good tap target.
- **The unsubscribe link is only 16px tall** (13px type in the footer). That is under the 44px target, though it sits on its own line with space around it. This is a design note, not copy: if the footer is revisited, give the link `display:inline-block; padding:12px 0`. It is out of scope for this pass.
- **The content column is about 264px wide** (16px outer padding plus 32px card padding on each side). That is tight but readable. Cutting the card padding to 24px below 480px would give back 16px. Also a design note, and optional.

## 8. One-click unsubscribe: a non-copy note

The brief says "one-click unsubscribe stays". Today it takes two steps. The footer link opens `/alerts/unsubscribe`, and the seeker presses "Stop job alert emails". That is deliberate and right (`seekerAlerts.ts:118-121`): mail scanners pre-open links, so a link that unsubscribed on open would switch alerts off for people who never clicked. No sign-in is needed, so it is still low friction.

The send (`notify.ts:233`) carries no `List-Unsubscribe` or `List-Unsubscribe-Post: List-Unsubscribe=One-Click` header. Adding them, pointed at the `alert-unsubscribe` function (POST only, so scanners can't trigger it), would give a true one-click unsubscribe. Gmail on Android would also show its own Unsubscribe button next to the sender, and it helps the email reach the inbox. That is a code change to `sendOnceEmail` (Resend accepts a `headers` field), so it needs Harry's go and belongs with L-24's code, not this copy pass. I recommend it before the first real alert (L-05).

## 9. The full email after the edits (Variant B)

```
Subject:   Relief milker at [Farm name] matches you
Preheader: In [Region]. Have a look and apply if it suits.

A new job matches you

Hi [first name],

Relief milker at [Farm name] in [Region] is new on TopFarms and matches your profile.

Have a look and apply if it suits.

[ Find work ]

You get these emails because you asked TopFarms to tell you when a new job matches you.
Unsubscribe from job alerts
```

Variant A is the same, except the body line reads "... is new on TopFarms, and it's a Strong match for you."

## 10. Checks run on this file

- Rules: band word only and never a number (A), or no band (B); "Find work" is the only action label; no counts; no invented facts; consent and the unsubscribe link are kept; nothing says or implies that the worker pays.
- No em dashes. Checked with `LC_ALL=C grep -c $'\xe2\x80\x94'`, which returns 0.
- No real person, farm or group names. Placeholders only.
