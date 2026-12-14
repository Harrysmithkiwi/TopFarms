# Incident runbook

For the six-week pilot, owner on call. **[OWNER]** marks a step that needs a dashboard login or
a production write; Claude can read logs and prepare the change. Supabase project ref: `inlagtgpynemhipnqvty`.

First: note the time. Check Sentry (Issues, `environment:production`).

## 1. Site down

The Uptime workflow (`.github/workflows/uptime.yml`) curls `/`, `/jobs`, Supabase auth health
and the jobs REST endpoint every 30 minutes. A failed run emails the repo owner.

1. See which check failed: `gh run list --workflow uptime.yml --limit 5`, then `gh run view <id> --log-failed`.
2. Site checks failed, Supabase passed: the app is down. Vercel dashboard > project `top-farms` >
   Deployments. Is the latest production deployment Ready? Its page has the build logs.
3. **[OWNER]** Roll back: Deployments > the last good production deployment > `...` >
   Instant Rollback (or `vercel rollback <deployment-url>`). Then revert the bad commit on a
   branch, open a PR, and merge once CI is green. Merging to main redeploys.
4. Supabase checks failed: check status.supabase.com, then Supabase dashboard > Project
   overview. A platform outage is not ours to fix; pause and say so (section 6).
5. Domain or SSL errors: DNS is at Cloudflare; Vercel CNAMEs must stay DNS-only (grey cloud).

## 2. An edge function failing

1. Supabase dashboard > Edge Functions > the function > Logs (or Invocations for status codes).
2. A missing or wrong secret shows as a 500 at start-up: Edge Functions > Secrets.
   **[OWNER]** to change a secret.
3. Fix on a branch, run every gate (`npx tsc -b`, `npm run lint`, `npx vitest run`,
   `npm run design-gate`, `npm run build`), then deploy that branch:
   `gh workflow run supabase-deploy.yml --ref <branch>` and `gh run watch`. The deploy step is
   continue-on-error, so read the run log; a green tick alone does not prove it deployed.
4. Roll back: run the same workflow with `--ref` at a branch made on the last good commit.
5. Merging to main also deploys changed functions.

## 3. Emails not sending

All mail (auth emails and notifications) goes out through one Resend account on the free plan:
100 a day, 3,000 a month. Near the cap, alerts and digests defer; transactional mail always
sends (`EMAIL_BUDGET` in `supabase/functions/_shared/notify.ts`).

1. Resend dashboard > Emails: bounced, failed, or nothing sent at all? Usage page shows the quota.
2. Quota hit: wait for the reset, or **[OWNER]** upgrade the Resend plan. Auth emails share the
   quota, so sign-ups stall too.
3. Resend > Domains > `topfarms.co.nz` must show Verified. If not, compare the DNS records at
   Cloudflare with the ones Resend lists.
4. DMARC: `dig +short TXT _dmarc.topfarms.co.nz` should return `v=DMARC1; p=none; rua=...`.
   Reports arrive at `dmarc@` via Cloudflare Email Routing.
5. Auth emails only: Supabase > Authentication > Emails > SMTP settings (username `resend`).
6. Function errors: logs for `notify-job-matches`, `send-followup-emails`, `notify-job-filled`,
   `send-document-status-email` (section 2).

## 4. Stripe webhook failing

The endpoint is the `stripe-webhook` edge function (`verify_jwt = false` in
`supabase/config.toml`; it checks the `stripe-signature` header instead).

1. Stripe dashboard > Developers > Webhooks > the endpoint > Event deliveries. Note the status code.
2. 400 on every event: the signing secret drifted. **[OWNER]** copy the endpoint's signing
   secret into Supabase Edge Functions > Secrets as `STRIPE_WEBHOOK_SECRET`.
3. 401: the function redeployed with JWT checks on. Confirm `config.toml` still has
   `verify_jwt = false` under `[functions.stripe-webhook]`, then redeploy (section 2).
4. 500: read the function logs (section 2).
5. Once fixed, **[OWNER]** resend the failed events from the same Stripe page. The handler is
   safe to replay. Paid invoices it could not match appear under `/admin/revenue`.
6. Refunds and disputes are only logged; handle them in Stripe.

## 5. Data leak or suspected abuse

1. Supabase > Advisors > Security Advisor. Fix any error-level finding first.
2. **[OWNER]** Suspend the account: `/admin/employers` or `/admin/seekers` > open the profile >
   Suspend. This calls `admin_set_user_active`, and RLS treats a suspended user as having no
   role (migration `088_suspension_actually_gates.sql`).
3. **[OWNER]** Rotate any key that may have leaked, then update every place that holds it:
   - Supabase service role or JWT secret: Project Settings > API Keys. A new anon key must also
     go into Vercel env `VITE_SUPABASE_ANON_KEY`, `.github/workflows/ci.yml` and `uptime.yml`.
   - Stripe: Developers > API keys > Roll key, then Supabase secret `STRIPE_SECRET_KEY`.
   - Resend: API Keys > revoke and create, then Supabase secret `RESEND_API_KEY`.
4. Abusive listing: `/admin/jobs` to find it, then pause or archive it (section 6 SQL, one id).
5. **[OWNER]** If personal information leaked and serious harm is likely, the Privacy Act 2020
   requires notifying the Privacy Commissioner and the affected people as soon as practicable.

## 6. Pausing the pilot

1. **[OWNER]** Auto-reply: `hello@topfarms.co.nz` forwards to `admin.topfarms@gmail.com`
   (Cloudflare Email Routing). In that Gmail: Settings > See all settings > General >
   Vacation responder. Say the pilot is paused and when you will reply.
2. **[OWNER]** Hide listings in Supabase > SQL Editor. Save the ids it returns:
   `UPDATE public.jobs SET status = 'paused' WHERE status = 'active' RETURNING id;`
   To resume, set exactly those ids back: `UPDATE public.jobs SET status = 'active' WHERE id IN (...);`
3. **[OWNER]** Stop scheduled emails: `SELECT jobid, jobname, active FROM cron.job;` then
   `SELECT cron.alter_job(<jobid>, active := false);` for the email jobs. Re-enable with `true`.
4. Tell the pilot farms and seekers yourself.

## Content-Security-Policy reports

`vercel.json` sends `Content-Security-Policy-Report-Only`; violations arrive in Sentry as CSP
issues. Enforce only after a week of explained reports (steps: commit `7899068`; the app has
no `src/entry.server.tsx` yet, `npx react-router reveal` creates it).
