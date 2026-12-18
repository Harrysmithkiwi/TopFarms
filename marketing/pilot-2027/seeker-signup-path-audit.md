# Seeker signup path audit (pilot, M1)

Drafted 2026-12-16 for tickets L-14, L-03, L-05 and L-13. Skills used: signup, cro, analytics.
Sources: code on `docs/marketing-m0` (same as `origin/main` for every file cited), the
migration LEDGER, and one read-only load of the public signup page at a 375 px viewport. No
form was typed into or submitted. Nothing here was run against the database.

**The seeker:** an old Android on rural data, English as a second language. They tap the
Facebook DM link `https://www.topfarms.co.nz/signup?role=seeker&ref=fb` inside Messenger's
in-app browser.

**Goal of the path:** a profile the match engine can see, alert consent, then an application.

## Correction to the brief

L-14 has shipped. `?ref=fb` is no longer dropped.

- `src/lib/signupRef.ts:13-21` reads the ref two ways. A hex or UUID is a lead id. `fb`,
  `email` and `friend` are channels, and anything else becomes `other`.
- `src/contexts/AuthContext.tsx:198` sends the channel as signup metadata.
- `handle_new_user` (migration 113) writes it to `user_roles.signup_channel`.
- It was merged in `167015f`. LEDGER.md:138 marks migration 113 applied by the connector.
- The bundle served at `/signup` contains the channel code (checked 2026-12-16).

One gap remains: **the Google path loses the channel** (finding F2).

## The path, step by step

Drop-off ratings are judgement from the code, not measured. The pilot has no data yet.

### 0. Landing: `/signup?role=seeker&ref=fb`

| What | Detail |
|---|---|
| Delivery | A client-rendered shell: prod returns 6 KB of HTML with no form in it. The page loads about 520 KB compressed (36 JS, CSS and font files, summed with curl on 2026-12-16; the four font files don't block the form). On rural 3G that is several seconds of blank or straw screen. **Not timed on a real phone yet; make it an L-03 check.** |
| Above the fold (375x812) | A straw strip of about 300 px: the logo, "I'm looking for work" and the promise "Build your profile now and apply the day a farm posts." (`AuthLayout.tsx:47, 101-103`). Below it: "Create your account", the subtitle, Continue with Google, "or", the role doors with Seeker preselected, and the email field. Password, terms and the submit button are below the fold. |
| Copy | Title "Create your account". Subtitle "Join TopFarms, the agricultural job marketplace" (`SignUp.tsx:148-149`). The DM promised that TopFarms matches you to farms hiring near you, free for workers (Q25). The strip's promise is good, but **nothing on the page says "free for workers" or "near you".** "Agricultural job marketplace" is harder English than "farm jobs". |
| Drop-off | **High.** A slow blank load, then a page that doesn't repeat the "free" the message promised. |

### 1. Account form (`SignUp.tsx`)

| Field | Required | Notes |
|---|---|---|
| Role doors | Yes, preselected from `?role=seeker` | The door is labelled "Seeker". That is site language; the DM never used it. The sub-line "I'm looking for work" is clear. |
| Email | Yes | `type=email`, autocomplete on, inline zod error. Many Facebook-first users rarely open the inbox they sign up with (see step 2). |
| Password | Yes | 10+ characters, a letter and a number, at most 72 bytes (`passwordPolicy.ts:13-25`). **The rules show only after a failed submit.** The meter says Weak, Fair, Good or Strong and never says what's missing. Show/hide toggle present. |
| Terms checkbox | Yes | Links open in new tabs; inside an in-app browser that can strand the user. |
| Continue with Google | Alternative | The first button on the page (`SignUp.tsx:157-189`). See F1 and F2. |

Submit says "Create account" (`SignUp.tsx:337`). Errors are toasts that stay up until closed
(`SignUp.tsx:124-127`). Supabase's English error text is passed through as is.

**Drop-off: medium-high.** Password rules are found by failing. A Google button that likely
fails in Messenger sits on top.

### 2. Email confirmation

- Sign-up moves to `/auth/verify`, which says "Check your inbox" and names the address. The
  link expires after 24 hours, with a spam-folder hint and a resend button
  (`VerifyEmail.tsx:160-227`).
- The email link carries a token hash and is verified by `/auth/confirm/:type/:tokenHash`
  (`ConfirmEmail.tsx`; PRE-LAUNCH-CHECKLIST says all five templates carry `{{ .TokenHash }}`).
  So it works when the email app opens the link in Chrome rather than in Messenger. **Good.**
- The email's own copy isn't in the repo. It lives in the Supabase dashboard, so this audit
  hasn't read it.
- After confirming, the seeker goes to `dashboardPathFor('seeker')`, which is
  `/dashboard/seeker` (`ConfirmEmail.tsx:125`, `VerifyEmail.tsx:75`), not to onboarding.
- The dashboard shows "Welcome to TopFarms", then the waitlist panel when there are no live
  jobs, then a card "Finish your profile to be matched to farms" with a "Complete your
  profile" button (`SeekerDashboard.tsx:639-665`). That button adds one more tap before
  profile building starts.
- **Drop-off: highest on the path.** The seeker has to leave Messenger, find the email
  (possibly in spam), tap the link, land on a dashboard and tap again. Nothing on the verify
  page tells them they can stop worrying about Messenger.

### 3. Onboarding step 1 of 7: "About you" (the matchable core)

| Field | Required | Notes |
|---|---|---|
| First name, last name, phone | No | Not marked optional. Privacy line: "Employers see your first name and last initial while deciding..." (`SeekerContactFields.tsx:32-34`). A failed save toasts a string that contains an em dash (`SeekerStep1FarmType.tsx:92`). |
| Farm type chips (9) | **Yes**, at least one | Hint text contains an em dash (`:131`). `sector_pref` is load-bearing: without it the profile matches nothing (`:44-48`). |
| Region select | **Yes** | "Where do you want to work?" |
| Roles chips (12) | No | "Roles you're after" |
| Type of work chips (3) | No | "Casual, relief or part-time" is good: relief is the commonest seeker ask (9 of 23 posts). |

Continue stays disabled with a reason line until farm type and region are chosen
(`:72-77, 178-191`). **Drop-off: medium.** It's a long first screen, with seven inputs and
nothing saying only two are needed.

### 4. Steps 2 to 6 (all optional; none says so)

| Step | Fields | ESL / data risk |
|---|---|---|
| 2 Experience | Years, shed types, herd sizes | Dairy terms; fine for experienced, blank for green workers |
| 3 Qualifications | DairyNZ level, licence, certifications, **document upload** (5 files, 10 MB each) | The upload hint has an em dash (`SeekerStep3Qualifications.tsx:216`). Uploads on rural data are slow; most won't have a CV on the phone. |
| 4 Skills | Grouped checklist from the `skills` table; each tick adds a proficiency dropdown | The longest screen. It loads over the network first. |
| 5 Life situation | Couples toggle, accommodation toggle and housing type, preferred regions, minimum salary, available-from date, notice period | The heading "Life situation" is vague. The sub-line "Filter to jobs that offer housing" (`:128`) is tool language, not plain words. |
| 6 Visa | Visa status select; **job-alert consent checkbox**, unticked (`SeekerStep6Visa.tsx:90-108`) | The consent box sits on a screen headed "Visa status", which a citizen may skip past. |

- "Save and finish later" appears from step 2 on (`SeekerOnboarding.tsx:283-293`). Progress
  saves after every step.
- **No step from 2 to 6 says "optional".** A user who reads every field as required quits at
  step 3 or 4.
- **Drop-off: high cumulative.** A seeker who leaves before step 6 never sees the consent box.

### 5. Step 7: complete

- `onboarding_complete` is set when step 7 is reached (`SeekerOnboarding.tsx:169-180`). The
  dashboard's job strip appears only after that (`SeekerDashboard.tsx:307`).
- The screen lists matched jobs, each with a `MatchBand` word (Strong, Good or Possible) about
  the seeker (`SeekerStep7Complete.tsx:241`, `MatchBand.tsx:28-32`). Its buttons are "Find
  work" and "Edit profile".
- Note for the operator: the approved vision says a worker never sees "a number or a band
  for themselves". This screen shows the seeker their own band word (L-10, Q14), which
  conflicts with the vision. That is a ruling for the operator; this audit recommends nothing
  that adds to it.

### What "usable profile" means in the data

- A profile that has passed step 1 can be scored: sector, region and role are all set there.
- `job_alert_candidates` (migration 116) does not check `onboarding_complete`. The sender
  checks only consent plus a Strong or Good band (`_shared/seekerAlerts.ts:36-43`).
- LEDGER 123 records a sparse Canterbury profile banding Good (66). So **a step-1-only seeker
  can already get an alert, if they have consented.** Today consent is only on step 6.
- Applying needs only a `seeker_profiles` row (`JobDetail.tsx:321-329`), not a finished
  profile.

## Findings outside the main flow

- **F1. Google sign-in inside Messenger.** Google's policy refuses OAuth in embedded webviews
  (the `disallowed_useragent` error). The DM link opens in Messenger's webview, so the first
  button a seeker sees will probably fail there. Not checked on a phone: **add it to the
  L-03 walk.**
- **F2. The Google path loses the channel.**
  - `SignUp.tsx:52` stashes only a lead-id ref, never the channel. `SelectRole.tsx:64-67`
    writes only `ref`.
  - `user_roles` isn't client-writable (migration 118), and `set_user_role` takes only a
    role. So the fix needs a small definer RPC or migration, not a one-line client change.
  - On reading the code, `handle_new_user` (113) also gives an OAuth signup with no role
    metadata the role `seeker` at once. `SelectRole.tsx:44` would then skip the doors, and
    the sessionStorage ref is never read.
  - For seekers the role comes out right. A Google *employer* may be stuck as a seeker,
    because `set_user_role` assigns only once (066). Unverified; it is outside this audit.
    Raise it for L-03.
- **F3. The consent box breaks the Q29 and L-13 wording.**
  - The ruling says "an unticked box at seeker signup". The build put it on step 6
    (`10-l13-alert-consent.md:17`) because no profile row exists at account signup.
  - Step 1 does create the row (the first upsert), so step 1 satisfies the ruling's intent.

## Funnel analytics

### Events fired today (Vercel Web Analytics `track()`, comment at `src/root.tsx:110-114`)

| Event | Fires at | Props | `ref` attached? | Gaps |
|---|---|---|---|---|
| `signup_start` | `SignUp.tsx:100-102`, whenever a role is known | `role` | No | Fires on landing because `?role=seeker` preselects the role, so it counts page loads, not intent. Seen posting on the 2026-12-16 load. |
| `signup_complete` | `SignUp.tsx:129`, after `auth.signUp` returns | `role`, `attributed` | Half | `attributed` is "yes" only for a lead id, so every `ref=fb` signup reads **"no"**. It fires before email confirmation and never on the Google path. |
| `job_view` | `JobDetail.tsx:221` | `jobId` | No | |
| `apply_submit` | `seekerApplications.ts:26`, after a successful upsert | `jobId` | No | |
| `job_publish` | `JobStep8Success.tsx:24` | `jobId` | No | Employer side |

- **No event exists for** email confirmed, onboarding step reached, profile complete, or
  alert consent.
- **Unverified:** whether custom events are stored for this project. The project stays on
  Vercel Hobby (Q60), and as far as I know Vercel offers custom events only on paid plans.
  The `/_vercel/insights/event` POST returned 200, but that doesn't prove storage. Check the
  Events tab in the Vercel dashboard before relying on any of these numbers.

### Use the database for the pilot numbers

Every pilot question can be answered from tables that already exist. The founder funnel RPC
`admin_analytics_funnel` (migration 039) counts seekers signed up, onboarded, applied and
hired, but:

- it has no split by channel;
- it doesn't count consent;
- it counts unconfirmed signups, because `user_roles` rows are created before confirmation.

A read-only query for the Q51 snapshot covers all of that. It has not been run. The operator
says go first, and it runs through the read-only MCP.

```sql
select coalesce(ur.signup_channel, 'none') as channel,
       count(distinct ur.user_id)                                    as signed_up,
       count(distinct ur.user_id) filter (where u.email_confirmed_at is not null) as confirmed,
       count(distinct sp.id)                                         as profile_started,
       count(distinct sp.id) filter (where sp.onboarding_complete)   as profile_complete,
       count(distinct sp.id) filter (where sp.job_alert_consent)     as alert_consent,
       count(distinct a.seeker_id)                                   as applied
from public.user_roles ur
join auth.users u on u.id = ur.user_id
left join public.seeker_profiles sp on sp.user_id = ur.user_id
left join public.applications a on a.seeker_id = sp.id
where ur.role = 'seeker' and ur.created_at >= date '2027-01-19'
group by 1 order by 1;
```

Google signups land in the `none` row until F2 is fixed.

## Recommendations, ranked by expected effect on completed seeker profiles

Each one is the smallest change. Nothing here shows a worker a score, adds a paid step or adds
a pop-up. Every code change still needs the operator's go and the five gates.

1. **Send a newly confirmed seeker straight into onboarding.** In `VerifyEmail.tsx:75`, and in
   `ConfirmEmail.tsx:125` for the `signup` type only (it also handles email changes), when
   there is no return target and the role is `seeker`, go to
   `/onboarding/seeker` instead of `dashboardPathFor(role)`. The wizard already sends finished
   profiles to the editor (`SeekerOnboarding.tsx:113-115`). This removes a tap and the
   waitlist panel at the most fragile moment.
2. **Tell the seeker which steps are optional.**
   - Under the step 1 heading (`SeekerStep1FarmType.tsx:119-120`), add "Only farm type and
     region are needed. Everything else helps farms find you."
   - Add "(optional)" to the step 2 to 6 headings and to the name and phone labels.
   - Replace the three em-dash strings while there: `SeekerStep1FarmType.tsx:92`, `:131` and
     `SeekerStep3Qualifications.tsx:216`.
   - Copy only, no logic.
3. **Say "free" where the seeker lands.** The subtitle at `SignUp.tsx:149` is shared by both
   roles, and `SignUp.tsx:32-33` records that brand lines name no country. So change the
   seeker-only promise at `AuthLayout.tsx:47` instead. For example: "Build your profile free
   and apply the day a farm posts. Workers never pay." That repeats the DM's promise in plain
   words. The operator picks the words.
4. **Show the password rules before the first try.** Add
   `helperText="At least 10 characters, with a letter and a number."` to the password
   `Input` at `SignUp.tsx:235-241`. The prop exists (`Input.tsx:8, 84-86`).
5. **Hide Google sign-in inside the Facebook and Instagram in-app browsers.** At
   `SignUp.tsx:156`, render the Google button only when `navigator.userAgent` doesn't match
   `/FBAN|FBAV|Instagram/`. Confirm F1 on the L-03 walk first; if Google works there, skip
   this.
6. **Help the email handoff.** On `VerifyEmail.tsx:171-187`, add "Open your email app. The
   link opens TopFarms in your browser, and you can carry on there." Leave email confirmation
   on:
   - turning it off is an auth setting that needs the operator's go;
   - it would send L-24 alerts to unchecked addresses, which harms the Resend sender's
     reputation.
7. **Plain words on step 5.** Rename the heading "Life situation" to "Housing, pay and start
   date". Replace "Filter to jobs that offer housing" with "Show jobs that offer housing"
   (`SeekerStep5LifeSituation.tsx:91-93` and the accommodation sub-line).
8. **Time the cold load on a real phone (L-03).** About 520 KB on first load is the biggest
   unknown on the path. No code change until it's measured.

### Alert reach (ranked apart: it doesn't raise completion)

**R. Move the alert consent box to step 1.** Render the existing `job_alert_consent` Checkbox
in `SeekerStep1FarmType.tsx` near the submit row (`:176`), unticked and with the same label,
and drop `showAlertConsent` from step 6 (`SeekerOnboarding.tsx:379`). Today only seekers who
reach step 6 can consent, yet a step-1-only profile can already match Good. This widens who
can get an L-24 alert, the pilot's critical path to an application, and brings the build back
to Q29's "at signup" (F3). It has the biggest effect of anything here on the pilot's outcome,
just not on profile completion.

### Analytics fixes (measurement, not completion)

- **A1.** At `SignUp.tsx:129`, add `channel: signupChannel ?? 'none'` to `signup_complete`. Add
  the same to `signup_start` at `:101`.
- **A2.** In the `handleStepComplete` success branch (`SeekerOnboarding.tsx:228`), add
  `track('onboarding_step', { step: stepIndex + 1 })` and, on the last step,
  `track('profile_complete', { consent: ... })`. No PII.
- **A3.** For F2, carry the channel through Google with a definer RPC that sets
  `signup_channel` once, only while it is null. That is a schema change, so it needs the
  operator's go.
- **A4.** Treat the SQL above as the source of truth for the weekly snapshot. Use the Vercel
  events only for page-level shape, once the dashboard confirms they are stored.

## Checks to add to the L-03 phone walk

- Load the DM link inside Messenger on an Android on 3G; time until the email field can be
  typed in.
- Tap Continue with Google inside Messenger (F1).
- Confirm the email from the phone's mail app; note where the link opens and where the seeker
  lands.
- Read the Supabase confirmation email copy on the phone (not in the repo).
