# Marketing playbook phase: plan

Drafted 2026-12-16. **Approved by Harry 2026-12-16:** start M0.1 and the L-26 edit pass now; Featured struck from the directive and PRD.

## What this is

A workflow for using the 53 installed Corey Haines marketing skills (`marketing-skills:*`, repackaged unchanged from coreyhaines31/marketingskills) to make TopFarms' marketing systems and assets.
Part 1 is the pilot launch on 19 January 2027. Part 2 is general marketing after the first hire.

Two things fix its shape:

1. **The pilot map comes first.** `.planning/launch-pilot/map.md` already decides the pilot's channels: employers by email, seekers by Facebook DM, supply first, 3 to 5 friendly farms post first.
   This plan does not reopen those decisions. It makes the assets they need, better and faster.
2. **`STRATEGY.md` § Vision is the brief for every asset.** Its rules close off many of the skills' defaults:
   - no invented numbers, testimonials or "join 500 farms";
   - no tiny counts;
   - no boosts or pinning for a fee;
   - workers never pay;
   - every outreach message names its sender and has a working STOP line;
   - harvested jobs are never listings;
   - immigration work is parked.

   Many skills default to tactics TopFarms has ruled out. The workflow puts a vision check on every asset before Harry sees it.

## How the skills work

Every skill first reads one shared context file, `.agents/product-marketing.md`; 53 of the 53 skills look for it.
Without that file, each skill asks the same 20 questions again, or guesses. With it, each skill starts from TopFarms' real position.
**Writing that file is step one.** Nothing else runs well until it exists.

The skills fall into four groups.

| Group | Skills |
| --- | --- |
| Foundation | product-marketing, customer-research, competitor-profiling, reverse-engineer-marketing, marketing-council, marketing-psychology, marketing-plan, marketing-ideas |
| Make assets | copywriting, copy-editing, cold-email, emails, social, community-marketing, image, video, sales-enablement, lead-magnets, free-tools, public-relations, offers |
| Grow and find | prospecting, launch, content-strategy, seo-audit, ai-seo, schema, programmatic-seo, site-architecture, link-building, co-marketing, events, referrals, influencer-marketing, directory-submissions, competitors |
| Measure and run | analytics, marketing-loops, cro, signup, onboarding, ab-testing, attribution, conversion-tracking, ads, ad-creative, revops, pricing, paywalls, popups, churn-prevention, sms, aso |

## Skill triage for TopFarms

**Now (pilot, by 14 January), only where an L-ticket needs it:** product-marketing, cold-email, copywriting, copy-editing, emails, community-marketing, prospecting, sales-enablement, signup, launch, analytics.

**During the pilot (19 January to early March):** marketing-loops, customer-research (interviews), cro, onboarding.

**After the first confirmed hire:** competitor-profiling, image (poster re-render), marketing-plan, marketing-ideas, marketing-psychology, public-relations, content-strategy, seo-audit, schema, ai-seo, programmatic-seo, site-architecture, co-marketing, events, referrals, social, video, lead-magnets, free-tools, link-building, influencer-marketing, marketing-council.

**Parked, with the reason:**

| Skill | Why parked |
| --- | --- |
| ads, ad-creative, conversion-tracking, attribution | Free tiers only. The `ref` signup parameter already attributes the pilot. |
| ab-testing | The pilot is too small to give a significant result. |
| pricing, offers, paywalls | Pricing is decided (v11 directive 1.19), and workers never pay. |
| churn-prevention, revops | No subscription to churn from, and no sales team. |
| popups, sms, aso | No pop-ups on a calm brand, no SMS consent base, and no app. |
| directory-submissions, competitors | Startup directories do not reach farmers. Comparison pages can wait until there is proof to compare. |
| reverse-engineer-marketing | Used once after the hire, as an input to competitor-profiling. Not its own step. |

Visa and immigration content is parked by the vision until the pilot produces a hire.

## The asset pipeline

Every asset goes through the same seven steps, so quality does not depend on which session made it.

1. **Brief.** Name the pilot ticket it serves (for example L-26), who it is for (employer or seeker), the one action it asks for, and where it will be used.
2. **Draft.** Use the matching Corey Haines skill, with `.agents/product-marketing.md` loaded.
3. **Vision check.** Test the draft against the accept and resist lines in `STRATEGY.md` and against the banned list below. Fix the draft, or drop it.
4. **Edit.** Run `marketing-skills:copy-editing`, then `humanizer` to remove AI tells. Check for no em dashes, plain New Zealand English and sector terms.
5. **Design** (for visual assets only). Use the `impeccable` skill and the v3.0 canon:
   - Satoshi type, cream ground;
   - straw on the seeker side only;
   - the four greens used as the canon says;
   - shadows tinted, never black;
   - no illustration;
   - licensed photographs only.

   Render from HTML in real tokens, as `marketing/posters/*/render.mjs` already does.
6. **Harry approves in chat.** Nothing is sent, posted or published without his go.
7. **Store.** Put templates and copy in `marketing/<campaign>/`. Writing to `lead_outreach_config` is a prod data write, so it needs Harry's separate go. The repo is public, so no lead names, farm names, group names or Facebook posts ever go in it.

**The banned list.** This is checked by hand in step 3. If Harry wants it, a small test (M0) checks it automatically.

- "sort", "score", "triage", "filter out", "weed out", "reject";
- any number not drawn from live data;
- testimonials or names without written consent;
- for employers, any "free" other than Q11's "Free to list, you only pay if you hire through TopFarms";
- an action label other than "Find work" or "Post a job";
- a fee without "+ GST";
- em dashes.

## Phases

### M0: Foundation (one session; adds no approval gate before 9 January)

| Step | Skill | Output |
| --- | --- | --- |
| M0.1 | product-marketing (auto-draft) | `.agents/product-marketing.md`: both ICPs, objections, customer language (paraphrased from the 23-post seeker corpus, no one quoted or named), and the competitor shelf from `docs/PRODUCT.md` (Facebook groups, word of mouth, agencies at 15 to 25% of salary). It **points at** `STRATEGY.md`, `docs/PRODUCT.md` and the brand canon and does not copy them, because copies rot (`marketing/BRAND.md` proved it). |

**Gate:** Harry corrects the context file whenever suits. M1 drafting does not wait on it.

Moved to after the hire, because no pilot ticket needs them:
- the competitor profiles;
- the `marketing/BRAND.md` fix (it still names the pre-v3.0 Newsreader and Inter);
- the poster re-render (the 2026-06 posters are pre-v3.0);
- the banned-list test.

### M1: Pilot launch assets (by 14 January; serves the critical path)

Drafts for L-26 already exist in `.planning/launch-pilot/issues/22-outreach-drafts.md`, and Q11, Q12, Q22, Q25 and Q52 rule their content. M1 is an edit pass on those drafts, not fresh writing.

| Asset | Skill(s) | Ticket |
| --- | --- | --- |
| Edit pass on the existing employer email, seeker DM and one-line follow-up | cold-email, copy-editing, humanizer | L-26 (Harry still picks the STOP wording) |
| Facebook group working notes: each group's rules, asking admins, timing (consent is already ruled in Q12) | community-marketing | L-22 |
| Tranche-1 qualification check against Q21 (the list stays local, never committed) | prospecting | L-27 |
| Seeker job-alert email copy | emails | L-24 |
| The seeker path from `/signup?role=seeker&ref=fb` on an old Android: fields, steps, drop-off | signup, cro | L-14, L-03 |
| Employer one-pager for the friendly farms: how matching works, fee bands + GST, the guarantee | sales-enablement | L-21 |
| Run-of-show for 15 to 19 January | launch | L-23 |
| Check that the funnel `track()` events in `src/root.tsx` fire and that `ref` joins to signups | analytics | L-05 |

**Gate:** each asset passes the pipeline and Harry approves it. Templates are saved in `lead_outreach_config` by L-26's date.

### M2: Run the pilot (19 January to early March)

- **Weekly pilot report** (marketing-loops; scheduling it needs Harry's go). Each week it reads, without changing anything:
  - sends, bounces, replies, STOPs;
  - signups by `ref`;
  - applications;
  - alerts sent.

  It flags the stop rules from L-23b: bounces over 5%, any spam complaint, or two opt-outs in a day. It runs on a schedule, and only Harry acts on what it finds.
- **Interviews** (customer-research). A short call with each employer who posts and each seeker who applies, to learn what nearly stopped them.
- **Fixes** (cro, onboarding). Change copy only where the report shows a drop.

**Gate:** one confirmed hire.

### M3: General marketing (after the first hire)

The first hire lifts the "truth before growth" limit for one story. It gives one real placement, and with written consent, one named case study.

| Stream | Skills | First output |
| --- | --- | --- |
| Proof | public-relations, video, image | The case study, a pitch to rural press and radio (outlets to confirm), and the posters re-rendered in v3.0 |
| Search | seo-audit, schema, ai-seo, programmatic-seo, site-architecture | Check the `JobPosting` schema in `src/routes/job-detail.tsx` against Google for Jobs. Build role-by-region pages **only where real jobs exist**, never empty or thin. |
| Partners | co-marketing, events | Lincoln University (named in the seeker plan) and rural newsletters. Other bodies and field-day dates to confirm. |
| Content | content-strategy, social, lead-magnets, free-tools | One topic cluster per sector. A free tool, such as a worker's pay-and-accommodation calculator, built only on published survey data and never on invented figures. |
| Word of mouth | referrals | A worker refer-a-mate loop with no money from workers. Any reward is decided against the vision first. |

**Gate:** a dated M3 plan from `marketing-plan` that orders the streams by the team's real time. That is Harry, plus Claude sessions.

## Where the work happens

- **One session per phase**, run from this plan. For M1, the assets are independent, so they can run as parallel sessions, one asset each.
- **Plan, then make.** Each phase is planned and approved before assets are made, the same as the pilot map.
- **Files:**
  - `.agents/product-marketing.md` holds the shared context;
  - `marketing/pilot-2027/` holds the M1 assets;
  - `marketing/<campaign>/` holds later campaigns;
  - this file is the index.

  Each file stays under 20,000 bytes.

## Conflicts found while planning

1. **The $99 Featured listing is still in the docs.**
   - Where: `docs/design/v11-DIRECTIVE.md` §1.19 (lines 508 to 510, "top of search, a highlighted card") and `docs/_canonical/PRD.md:56`.
   - Conflict: the approved vision says "no listing is boosted or pinned for a fee".
   - Fix: strike Featured from both docs. This changes docs only.
2. **Verbatim customer language versus privacy.**
   - The product-marketing skill asks for exact customer quotes.
   - The corpus is real people's posts, and the repo is public.
   - The context file therefore paraphrases.

## Decisions for Harry, with my recommendation

1. **When to start.**
   - Now: M0.1, plus the M1 edit passes for L-26 and L-24, which are on the critical path.
   - After the hire: everything else.
2. **Featured.** Strike it from both docs, to match the vision.
3. **Sessions.**
   - One session for M0.1 and the L-26 edit pass.
   - The rest of M1 as parallel sessions, once the context file exists.
