# Email font fallback: Satoshi to system fonts

Research note, 2026-12-09. Primary sources only; every claim carries a URL. "Unverified" marks
anything not confirmed from a primary source in this session; "judgement" marks my own design call.

## 0. What the emails do today (repo, verified by grep)

- HTML is built as inline-styled template strings; no `<style>` block, no `@font-face`, no `<link>`.
- Every HTML email sets the same stack: `font-family:DM Sans,-apple-system,Helvetica Neue,sans-serif`
  - `supabase/functions/notify-job-matches/index.ts:42`
  - `supabase/functions/notify-job-filled/index.ts:38`
  - `supabase/functions/send-document-status-email/index.ts:109`
  - `supabase/functions/send-followup-emails/index.ts:52`
  - `supabase/functions/create-placement-invoice/index.ts:389` (hire-confirmation email to the seeker via Resend; a bare `<div>`, no `<html>`/`<head>`)
- `lead-draft-email` builds no HTML: it stores `{subject, body}` plain text for the admin to send
  by hand (`lead-draft-email/index.ts:4-9`). Out of scope for a font stack.
- DM Sans is not part of the v3.0 canon (Satoshi is the only typeface) and is never loaded in email,
  so recipients without DM Sans installed already see a fallback. Whether that leading uninstalled
  name already trips Outlook into Times New Roman today is **unverified** (see section 3).

## 1. Which clients load web fonts

Source of record: caniemail, whose data files link the Email on Acid test runs behind them.
- `@font-face`: https://www.caniemail.com/features/css-at-font-face/ (last test 2023-12-19; raw data
  https://raw.githubusercontent.com/hteumeuleu/caniemail/main/_features/css-at-font-face.md)
- `<link>`: https://www.caniemail.com/features/html-link/ (last test 2023-12-21; raw data
  https://raw.githubusercontent.com/hteumeuleu/caniemail/main/_features/html-link.md)

| Client | `@font-face` | `<link>` | Notes |
| --- | --- | --- | --- |
| Gmail web | No | No | Roboto / Google Sans render only because Gmail's own UI loads them (caniemail note 6) |
| Gmail iOS / Android / mobile web | No | No | |
| Apple Mail macOS (12.2) | Yes | Yes | |
| Apple Mail iOS (10.3, 12.3.1) | Yes | Yes (12.1, 17.2) | |
| Outlook Windows 2007-2016 (Word engine) | Partial + buggy | Element supported | Declaration parsed, remote fonts ignored; elements using an `@font-face` font drop the stack and render Times New Roman (notes 4, 5) |
| Outlook Windows 2019 (Word engine) | Partial | Element supported | Remote fonts ignored (note 4); note 5 not recorded for 2019 |
| Outlook.com (2019-07, 2023-12) | No | No | |
| Outlook macOS | Yes (2011, 2016), **No (16.80)** | Yes, then No (16.80) | Current Outlook for Mac does not load them |
| Outlook iOS / Android | No (iOS 3.29.0; Android) | No | |
| Windows Mail | No | Yes | |
| Yahoo web / iOS / Android | No | No | |
| Samsung Email | Yes, except Microsoft-hosted addresses (note 8) | No | |

Litmus's own table (https://www.litmus.com/blog/the-ultimate-guide-to-web-fonts) agrees on Gmail,
Outlook 2013-2021, Office 365, Outlook.com, Yahoo, the Outlook app (No) and Apple Mail / iOS (Yes).
It **disagrees** in two places: Samsung Mail is No (caniemail: Yes with a caveat), and Outlook for
Mac is Yes with no version qualifier (caniemail: No as of 16.80). Litmus gives no test date.

**New Outlook for Windows:** Litmus says it is based on the Outlook web apps and uses a browser
engine rather than Word (https://www.litmus.com/blog/a-guide-to-rendering-differences-in-microsoft-outlook-clients,
search snippet only, page not read in full). That it therefore matches Outlook.com's "No" for web
fonts is **unverified**.

Net: a Satoshi `@font-face` would reach Apple Mail (macOS/iOS) and, per caniemail, Samsung Email.
Everyone else sees the fallback, so **the fallback stack is the design**, not a contingency.

## 2. Licence: may an email reference Satoshi?

Source: ITF Free Font License v2.0 (17 Aug 2026), https://www.fontshare.com/licenses/itf-ffl

The clause that carries the reading is §02's closing savings sentence, which says nothing in §02
restricts the Licensee's own use for "websites, applications or other permitted uses under Section 01".
§01 (paraphrased) grants use in any media and permits self-hosting via CSS `@font-face`. §02's
distribution ban lists email as a *channel for handing over the font software* (paraphrased), and §03
allows embedding in digital documents where the font cannot be extracted.

**Reading (not legal advice):** linking a woff2 on our own server from our own email is the same act
as the website already performs (§01 self-hosting, the same public URL), and the §02 savings sentence
carries it through to "other permitted uses under Section 01", which includes any media. The §02
"by email" wording targets sending the font files to people, which a CSS URL does not do. So
referencing Satoshi from email is **probably permitted**; attaching or embedding the file in the
message (data URI, attachment) would look like distribution and should not be done. The licence is
therefore **not** the deciding factor; client support and the Outlook bug are. ITF invites custom
requests (§09) if certainty is ever wanted.

## 3. The system stack that best approximates Satoshi

Judgement: no platform ships Satoshi, and the closest faces *available* in mail clients are each
platform's UI sans (neutral, large x-height). No source compares them to Satoshi.

| Platform | Face reached | Stack token | Source |
| --- | --- | --- | --- |
| macOS / iOS | San Francisco | `-apple-system` (WebKit); `BlinkMacSystemFont` (Chromium on Mac, source **unverified**) | https://webkit.org/blog/3709/using-the-system-font-in-web-content/ (page summary and meta description read, not full text) |
| Windows (classic + new Outlook, Edge webmail) | Segoe UI (Variable, Windows 11) | `'Segoe UI'` | https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/typography (page summary read: Segoe UI Variable is the system font, weights Thin to Bold) |
| Android | Roboto | `Roboto` | Litmus table note: Android default is Roboto, https://www.litmus.com/blog/the-ultimate-guide-to-web-fonts |
| Anything else | Helvetica / Arial | `Helvetica, Arial, sans-serif` | Litmus: Arial and Helvetica are pre-installed web-safe fonts, same URL |

Gmail's apps override the stack anyway (Litmus, above). Whether Gmail keeps a `font-family` value
containing `-apple-system` is **unverified**; if it drops that token, the next names still apply.

### The Outlook Word-engine caveat

- caniemail note 5: an element using a font declared via `@font-face` ignores the stack and renders
  **Times New Roman**; `mso-generic-font-family` / `mso-font-alt` control the fallback.
  https://www.caniemail.com/features/css-at-font-face/
- Email on Acid (2016 test write-up): a custom font at the top of the stack makes Outlook show Times
  New Roman; every test case there loads the font via `<link>`/`@import`. Fix 3 overrides the stack
  for Outlook only with an `<!--[if gte mso 9]>` `<style>` block using `!important`.
  https://www.emailonacid.com/blog/article/email-development/making-custom-font-stacks-work-in-outlook-update/
- Litmus: `mso-font-alt: 'Arial'` inside the `@font-face` block also fixes it.
  https://www.litmus.com/blog/the-ultimate-guide-to-web-fonts
- caniemail: Word-engine Outlook supports `<style>` if declared before use, and `!important` there
  only with a space before it (not inline).
  https://www.caniemail.com/features/html-style/ , https://www.caniemail.com/features/css-important/

Both primary sources tie the bug to a *loaded* custom font. Whether an undeclared, uninstalled first
name (`-apple-system`, or today's `DM Sans`) also triggers it is **unverified**. Prevention:
(a) declare no `@font-face`, removing the trigger the sources name; (b) add Email on Acid's Fix 3 as
cheap insurance so Word never walks the stack:

```html
<!--[if gte mso 9]><style>body,table,td,p,a,h1,h2,h3,span{font-family:'Segoe UI',Arial,sans-serif !important;}</style><![endif]-->
```

`mso-font-alt` only works inside an `@font-face` block, so it has no job once Satoshi is out.

## 4. Recommendation

1. **Do not include Satoshi** in email: it renders in Apple Mail (and maybe Samsung) only, and a
   declared webfont is the documented Times New Roman trigger in Word-engine Outlook. Licence is
   probably fine (section 2) but does not change this.
2. **One stack, everywhere** (replace the five `DM Sans,...` strings):

   ```
   -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif
   ```

   Ship it with the `<!--[if gte mso 9]>` override above in each template `<head>`.
   `create-placement-invoice` has no `<head>`; it would need the wrapper the other four use.
3. **Weight mapping: use only 400 and 700 in email.**
   - Word-engine Outlook and Windows Mail treat 0-599 as normal and 600-1000 as bold; Yahoo/AOL
     accept only the nine hundreds values. https://www.caniemail.com/features/css-font-weight/
   - Satoshi 900 display -> **700**. Outlook clamps 900 to bold anyway, and Segoe UI Variable tops
     out at Bold (Microsoft page above); whether SF or Roboto would render a true 900 is
     **unverified**, so 900 would render inconsistently. Carry display emphasis with size.
   - Satoshi 700 buttons / card titles -> **700**.
   - Satoshi 500 labels -> **400**, hierarchy from size and colour (Outlook renders 500 as normal).
     The `font-weight: 600` at `create-placement-invoice/index.ts:391,400` becomes 700.
   - Satoshi 400 body -> **400**.
4. One render pass (Litmus or Email on Acid) across Outlook 2016/2019, new Outlook, Gmail
   web/iOS/Android and Apple Mail settles the unverified items: new Outlook web-font behaviour,
   Gmail keeping `-apple-system`, and whether an uninstalled first name trips Outlook.
