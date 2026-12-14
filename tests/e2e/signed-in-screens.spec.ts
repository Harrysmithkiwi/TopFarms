import { test, expect, type Page, type Route } from '@playwright/test'
import { guardProdWrites, hasState, statePath, SKIP_NO_CREDS } from './helpers'

// The signed-in screens shipped 2026-12-14: employer new-applicant badges, the Mark as
// filled modal, the seeker "For you (N new)" tab and the admin "Needs a look" section.
//
// These accounts sign in against PRODUCTION, which holds zero jobs and zero applications.
// So every write is held by guardProdWrites, and the populated states are fed by route
// stubs over the Supabase REST responses: they test rendering, never the data.
// Never click Confirm in the modal or expand an applicant row here.

// One worker, in order: seven pages hydrating one account's session at once left some
// stuck on the auth "Loading" screen (seen 2026-12-14 with 7 workers; green with 1).
test.describe.configure({ mode: 'default' })

// Fake ids: valid UUIDs that cannot collide with a real row.
const PROFILE_ID = '00000000-0000-4000-8000-0000000000e1'
const JOB1 = '00000000-0000-4000-8000-000000000101'
const JOB2 = '00000000-0000-4000-8000-000000000102'

// Set E2E_SHOTS_DIR to save a 375-wide screenshot of each screen.
// fullPage repeats a fixed dialog down the page, so modal shots take the viewport only.
async function shot(page: Page, name: string, fullPage = true) {
  const dir = process.env.E2E_SHOTS_DIR
  if (!dir) return
  await page.setViewportSize({ width: 375, height: 812 })
  await page.screenshot({ path: `${dir}/${name}.png`, fullPage })
}

function fulfill(route: Route, rows: unknown[]) {
  const accept = route.request().headers()['accept'] ?? ''
  // Honour `col=eq.value` filters on columns the stub rows carry.
  for (const [key, value] of new URL(route.request().url()).searchParams) {
    if (!value.startsWith('eq.')) continue
    rows = rows.filter(
      (r) =>
        !(key in (r as object)) || String((r as Record<string, unknown>)[key]) === value.slice(3),
    )
  }
  const headers = {
    'content-range': rows.length ? `0-${rows.length - 1}/${rows.length}` : '*/0',
    // Cross-origin: without this the browser hides the count from supabase-js.
    'access-control-expose-headers': 'content-range',
  }
  // .single() asks for one object; PGRST116 is its no-row answer.
  if (accept.includes('vnd.pgrst.object')) {
    return rows.length
      ? route.fulfill({ json: rows[0], headers })
      : route.fulfill({ status: 406, json: { code: 'PGRST116', message: 'no rows' } })
  }
  return route.fulfill({ json: rows, headers })
}

/** Answer GETs on a table (or POSTs on a read RPC) with `rows`; writes fall through to the guard. */
async function stub(page: Page, path: string, rows: unknown[] | (() => unknown)) {
  const isRpc = path.startsWith('rpc/')
  await page.route(new RegExp(`/rest/v1/${path}(\\?|$)`), (route) => {
    const method = route.request().method()
    if (isRpc ? method !== 'POST' : !['GET', 'HEAD'].includes(method)) return route.fallback()
    if (typeof rows === 'function') return route.fulfill({ json: rows() })
    return fulfill(route, rows)
  })
}

const job = (id: string, title: string) => ({
  id,
  employer_id: PROFILE_ID,
  title,
  sector: 'dairy',
  role_type: 'farm_assistant',
  region: 'Canterbury',
  status: 'active',
  listing_tier: 1,
  salary_min: 55000,
  salary_max: 65000,
  pay_unit: 'year',
  contract_type: 'permanent',
  visa_sponsorship: false,
  couples_welcome: false,
  views_count: 12,
  created_at: '2026-12-01T00:00:00Z',
  expires_at: '2027-01-30T00:00:00Z',
})

const application = (n: number, jobId: string, viewedAt: string | null) => ({
  id: `00000000-0000-4000-8000-00000000020${n}`,
  job_id: jobId,
  status: 'applied',
  cover_note: null,
  created_at: '2026-12-10T00:00:00Z',
  viewed_at: viewedAt,
  application_notes: null,
  interview_accepted_at: null,
  seeker_profiles: {
    id: `00000000-0000-4000-8000-00000000030${n}`,
    user_id: `00000000-0000-4000-8000-00000000040${n}`,
    region: 'Canterbury',
    years_experience: 3,
    sector_pref: ['dairy'],
    visa_status: 'citizen',
    dairynz_level: null,
    couples_seeking: false,
    accommodation_needed: false,
    shed_types_experienced: [],
    herd_sizes_worked: [],
  },
})

/** An onboarded employer with two live listings and three applications (two on JOB1). */
async function stubEmployerBoard(page: Page, newCounts: { job_id: string; new_count: number }[]) {
  await stub(page, 'employer_profiles', [
    {
      id: PROFILE_ID,
      farm_name: 'E2E Test Farm',
      onboarding_step: 8,
      onboarding_complete: true,
    },
  ])
  await stub(page, 'jobs', [job(JOB1, 'Farm assistant'), job(JOB2, 'Herd manager')])
  await stub(page, 'applications', [
    application(1, JOB1, null),
    application(2, JOB1, '2026-12-11T00:00:00Z'),
    application(3, JOB2, null),
  ])
  for (const t of ['seeker_skills', 'match_scores', 'seeker_contacts', 'seeker_documents']) {
    await stub(page, t, [])
  }
  await stub(page, 'rpc/get_my_new_application_counts', () => newCounts)
}

async function gotoAndWaitFor(page: Page, path: string, rpc: string) {
  const rpcDone = page.waitForResponse((r) => r.url().includes(`/rpc/${rpc}`))
  await page.goto(path, { waitUntil: 'networkidle' })
  await rpcDone
}

// ---------------------------------------------------------------------------- employer

test.describe('employer: new-applicant badges and Mark as filled', () => {
  test.skip(() => !hasState('employer'), SKIP_NO_CREDS('employer'))
  test.use({ storageState: hasState('employer') ? statePath('employer') : undefined })

  let held: string[] = []
  test.beforeEach(async ({ page }) => {
    held = await guardProdWrites(page)
  })
  test.afterEach(() => {
    test.info().annotations.push({ type: 'held writes', description: held.join(', ') || 'none' })
  })

  test('zero new applications: no badge anywhere', async ({ page }) => {
    await stubEmployerBoard(page, [])
    await gotoAndWaitFor(page, '/dashboard/employer', 'get_my_new_application_counts')
    // Positive anchor first, so the absence below is not read during loading.
    await expect(page.getByRole('link', { name: /^View applicants \(2\)$/ })).toBeVisible()
    await expect(page.getByRole('link', { name: /^View applicants \(1\)$/ })).toBeVisible()
    await expect(page.getByText(/\d+ new/)).toHaveCount(0)
    await shot(page, 'employer-dashboard-no-new')
  })

  test('new applications: per-job "N new" and the Nav and Sidebar totals', async ({ page }) => {
    await stubEmployerBoard(page, [
      { job_id: JOB1, new_count: 1 },
      { job_id: JOB2, new_count: 1 },
    ])
    await gotoAndWaitFor(page, '/dashboard/employer', 'get_my_new_application_counts')
    await expect(
      page.getByRole('link', { name: 'View applicants (2) 1 new application', exact: true }),
    ).toBeVisible()
    await expect(
      page.getByRole('link', { name: 'View applicants (1) 1 new application', exact: true }),
    ).toBeVisible()
    // Desktop width: the Sidebar is hidden below md.
    await expect(
      page
        .getByRole('navigation', { name: 'Dashboard sections' })
        .getByRole('link', { name: 'Dashboard 2 new applications' }),
    ).toBeVisible()
    await shot(page, 'employer-dashboard-new-badges')
    // Phone width: no Sidebar, so the total rides on the Nav's menu.
    await page.setViewportSize({ width: 375, height: 812 })
    await page.getByRole('button', { name: 'Open menu' }).click()
    await expect(page.getByRole('link', { name: 'Dashboard 2 new applications' })).toBeVisible()
    await shot(page, 'employer-nav-menu-total', false)
  })

  test('applicants board: the unopened application carries the New pill, the opened one not', async ({
    page,
  }) => {
    await stubEmployerBoard(page, [{ job_id: JOB1, new_count: 1 }])
    await page.goto(`/dashboard/employer/jobs/${JOB1}/applicants`, { waitUntil: 'networkidle' })
    const panels = page.getByRole('button', { expanded: false })
    await expect(panels.filter({ hasText: 'Canterbury' }).first()).toBeVisible({ timeout: 15_000 })
    await expect(page.getByText('Unopened application', { exact: true })).toHaveCount(1)
    await shot(page, 'employer-applicants-new-pill')
  })

  test('Mark as filled with nobody at Offered: points to the board, Confirm stays off', async ({
    page,
  }) => {
    await stubEmployerBoard(page, [])
    await stub(page, 'rpc/get_applicants_for_job', () => [
      // Not hireable from the modal: filtered out.
      {
        id: 'a1',
        seeker_id: 's1',
        status: 'shortlisted',
        display_name: 'Not Listed',
        match_score: 70,
      },
    ])
    await gotoAndWaitFor(page, '/dashboard/employer', 'get_my_new_application_counts')
    await page.getByRole('button', { name: 'Mark as filled' }).first().click()

    const dialog = page.getByRole('dialog', { name: 'Mark as filled' })
    await expect(dialog.getByText('Nobody is at Offered yet')).toBeVisible()
    await expect(dialog.getByRole('link', { name: 'applicants board' })).toHaveAttribute(
      'href',
      `/dashboard/employer/jobs/${JOB1}/applicants`,
    )
    await expect(
      dialog.getByRole('radio', { name: 'Hired someone outside TopFarms' }),
    ).not.toBeChecked()
    await expect(dialog.getByText('Not Listed')).toHaveCount(0)
    await expect(dialog.getByRole('button', { name: 'Confirm filled' })).toBeDisabled()
    await shot(page, 'mark-filled-nobody-offered', false)
    await dialog.getByRole('button', { name: 'Cancel' }).click()
    await expect(dialog).toBeHidden()
  })

  test('Mark as filled lists Offered and Hired applicants; picking Offered explains the invoice', async ({
    page,
  }) => {
    await stubEmployerBoard(page, [])
    await stub(page, 'rpc/get_applicants_for_job', () => [
      { id: 'a1', seeker_id: 's1', status: 'offered', display_name: 'Aroha T.', match_score: 82 },
      { id: 'a2', seeker_id: 's2', status: 'hired', display_name: 'Sam K.', match_score: null },
      { id: 'a3', seeker_id: 's3', status: 'applied', display_name: 'Not Listed', match_score: 60 },
    ])
    await gotoAndWaitFor(page, '/dashboard/employer', 'get_my_new_application_counts')
    await page.getByRole('button', { name: 'Mark as filled' }).first().click()

    const dialog = page.getByRole('dialog', { name: 'Mark as filled' })
    const group = dialog.getByRole('radiogroup', { name: 'Who did you hire?' })
    await expect(group.getByRole('radio')).toHaveCount(3)
    await expect(group.getByText('Aroha T. • Offered • 82% match')).toBeVisible()
    await expect(group.getByText('Sam K. • Hired')).toBeVisible()
    await expect(group.getByText('Hired someone outside TopFarms')).toBeVisible()
    await expect(dialog.getByText('Not Listed')).toHaveCount(0)
    await expect(dialog.getByText('Nobody is at Offered yet')).toHaveCount(0)

    await group.getByText('Aroha T. • Offered • 82% match').click()
    await expect(dialog.getByText(/sends the placement fee invoice/)).toBeVisible()
    // Live, but never clicked: it would hire and invoice in production.
    await expect(dialog.getByRole('button', { name: 'Confirm hire and fill' })).toBeEnabled()
    await shot(page, 'mark-filled-offered-picked', false)
    await dialog.getByRole('button', { name: 'Cancel' }).click()
  })
})

// ------------------------------------------------------------------------------ seeker

test.describe('seeker: For you tab', () => {
  test.skip(() => !hasState('seeker'), SKIP_NO_CREDS('seeker'))
  test.use({ storageState: hasState('seeker') ? statePath('seeker') : undefined })

  let held: string[] = []
  test.beforeEach(async ({ page }) => {
    held = await guardProdWrites(page)
  })
  test.afterEach(() => {
    test.info().annotations.push({ type: 'held writes', description: held.join(', ') || 'none' })
  })

  /** Load the dashboard; skip unless the REAL account has a finished profile. */
  async function openDashboard(page: Page) {
    const profileRes = page.waitForResponse(
      (r) => r.url().includes('/rest/v1/seeker_profiles') && r.request().method() === 'GET',
    )
    await page.goto('/dashboard/seeker', { waitUntil: 'networkidle' })
    const res = await profileRes
    const profile = res.ok() ? ((await res.json()) as { onboarding_complete?: boolean }) : null
    test.skip(
      !profile?.onboarding_complete,
      'E2E seeker account has no finished seeker profile (known: the CI secret points at a ' +
        'profile-less seeker, Harry to fix). The For you tab only renders for onboarded seekers.',
    )
  }

  test('no matches: plain "For you" tab and its empty state', async ({ page }) => {
    await stub(page, 'rpc/get_my_match_bands', () => [])
    await openDashboard(page)
    await expect(page.getByText('No matches yet')).toBeVisible({ timeout: 15_000 })
    await expect(page.getByRole('tab', { name: 'For you', exact: true })).toBeVisible()
    await shot(page, 'seeker-for-you-empty')
  })

  test('matches since the last visit: "For you (1 new)", words not numbers', async ({ page }) => {
    // The real profile, with a fixed last-seen time so "new" is deterministic.
    await page.route(/\/rest\/v1\/seeker_profiles\?/, async (route) => {
      if (route.request().method() !== 'GET') return route.fallback()
      const res = await route.fetch()
      const body = await res.json().catch(() => null)
      if (!res.ok() || !body) return route.fulfill({ response: res })
      return route.fulfill({
        response: res,
        json: { ...body, matches_seen_at: '2026-12-05T00:00:00Z' },
      })
    })
    await stub(page, 'rpc/get_my_match_bands', () => [
      { job_id: JOB1, band: 'strong', dimensions: {}, blockers: [], has_explanation: false },
      { job_id: JOB2, band: 'good', dimensions: {}, blockers: [], has_explanation: false },
    ])
    const farm = { farm_name: 'E2E Test Farm' }
    await stub(page, 'jobs', [
      {
        ...job(JOB1, 'Farm assistant'),
        created_at: '2026-12-12T00:00:00Z',
        employer_profiles: farm,
      },
      { ...job(JOB2, 'Herd manager'), created_at: '2026-11-01T00:00:00Z', employer_profiles: farm },
    ])
    await openDashboard(page)

    await expect(page.getByRole('tab', { name: 'For you (1 new)' })).toBeVisible({
      timeout: 15_000,
    })
    const panel = page.getByRole('tabpanel')
    await expect(panel.getByText('Farm assistant')).toBeVisible()
    await expect(panel.getByText('Herd manager')).toBeVisible()
    await expect(panel.getByText('New', { exact: true })).toHaveCount(1)
    // A worker never sees a score for themselves.
    await expect(panel).not.toContainText('%')
    await shot(page, 'seeker-for-you-new')
  })
})

// ------------------------------------------------------------------------------- admin

test.describe('admin: Needs a look', () => {
  test.skip(() => !hasState('admin'), SKIP_NO_CREDS('admin'))
  test.use({ storageState: hasState('admin') ? statePath('admin') : undefined })

  let held: string[] = []
  test.beforeEach(async ({ page }) => {
    held = await guardProdWrites(page)
  })
  test.afterEach(() => {
    test.info().annotations.push({ type: 'held writes', description: held.join(', ') || 'none' })
  })

  const section = (page: Page) => page.getByRole('region', { name: 'Needs a look' })

  test('the live RPC answers: the section reaches a loaded state, not an error', async ({
    page,
  }) => {
    await gotoAndWaitFor(page, '/admin/revenue', 'admin_billing_flags')
    await expect(section(page).getByRole('heading', { name: 'Needs a look' })).toBeVisible()
    await expect(section(page).getByText('We could not load billing flags')).toHaveCount(0)
    await expect(section(page).getByText(/Your account no longer has admin access/)).toHaveCount(0)
    await expect(
      section(page).getByText('Nothing to check').or(section(page).getByRole('table').first()),
    ).toBeVisible()
  })

  test('empty: "Nothing to check"', async ({ page }) => {
    await stub(page, 'rpc/admin_billing_flags', () => ({
      outside_hires: [],
      unmatched_invoices: [],
    }))
    await gotoAndWaitFor(page, '/admin/revenue', 'admin_billing_flags')
    await expect(section(page).getByText('Nothing to check')).toBeVisible()
    await shot(page, 'admin-needs-a-look-empty')
  })

  test('populated: both lists render', async ({ page }) => {
    await stub(page, 'rpc/admin_billing_flags', () => ({
      outside_hires: [
        {
          job_id: JOB1,
          farm_name: 'E2E Test Farm',
          job_title: 'Farm assistant',
          filled_at: '2026-12-10T00:00:00Z',
          contacts_opened: 3,
        },
      ],
      unmatched_invoices: [
        {
          stripe_invoice_id: 'in_e2e_fake',
          hosted_invoice_url: null,
          amount_paid: 69000,
          received_at: '2026-12-11T00:00:00Z',
          farm_name: 'Other Farm',
          job_title: 'Herd manager',
        },
      ],
    }))
    await gotoAndWaitFor(page, '/admin/revenue', 'admin_billing_flags')
    const hires = section(page).getByRole('table', {
      name: 'Hired outside TopFarms after contacts were opened',
    })
    await expect(hires.getByRole('cell', { name: 'E2E Test Farm' })).toBeVisible()
    await expect(hires.getByRole('cell', { name: '3', exact: true })).toBeVisible()
    const invoices = section(page).getByRole('table', {
      name: 'Paid invoices with no placement fee',
    })
    await expect(invoices.getByRole('cell', { name: 'Other Farm' })).toBeVisible()
    await expect(invoices.getByRole('cell', { name: '$690', exact: true })).toBeVisible()
    await expect(section(page).getByText('Nothing to check')).toHaveCount(0)
    await shot(page, 'admin-needs-a-look-populated')
  })

  test('unauthorised: a 42501 from the RPC shows the access-lost state', async ({ page }) => {
    await page.route(/\/rest\/v1\/rpc\/admin_billing_flags/, (route) =>
      route.fulfill({
        status: 403,
        json: { code: '42501', message: 'forbidden', details: null, hint: null },
      }),
    )
    await gotoAndWaitFor(page, '/admin/revenue', 'admin_billing_flags')
    await expect(section(page).getByText(/Your account no longer has admin access/)).toBeVisible()
    await shot(page, 'admin-needs-a-look-unauthorised')
  })
})

for (const role of ['seeker', 'employer'] as const) {
  test.describe(`${role} refused at /admin/revenue`, () => {
    test.skip(() => !hasState(role), SKIP_NO_CREDS(role))
    test.use({ storageState: hasState(role) ? statePath(role) : undefined })

    test(`${role} sees Access denied, not the revenue page`, async ({ page }) => {
      await guardProdWrites(page)
      await page.goto('/admin/revenue', { waitUntil: 'networkidle' })
      await expect(page.getByText('Access denied')).toBeVisible({ timeout: 15_000 })
      await expect(page.getByRole('heading', { name: 'Needs a look' })).toHaveCount(0)
      if (role === 'employer') await shot(page, 'employer-refused-admin-revenue')
    })
  })
}
