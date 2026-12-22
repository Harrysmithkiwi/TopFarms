// The legacy route table, lifted verbatim out of main.tsx (v13 stage 3b).
//
// It is consumed two ways and must stay identical under both:
//   - library mode: main.tsx feeds it to createBrowserRouter (today)
//   - framework mode: src/routes/spa.tsx feeds it to useRoutes as the
//     client-only catch-all for every route that does not server-render
// Nothing in here changed during the migration. If a route needs a loader or
// server rendering, it gets promoted OUT of this table into its own route
// module under src/routes/ — it does not get data APIs added here, because
// useRoutes has none.
import { Suspense, lazy as reactLazy, type ComponentType, type ReactNode } from 'react'
import { PublicShell } from '@/components/shell/PublicShell'

// ─── Code splitting (audit task 2.1, F5) ────────────────────────────────────
// Home is lazy too since 2026-12-15. In framework mode '/' is served by routes/home.tsx, so
// this entry only exists for root's 404 check and never renders; importing Home eagerly
// put the landing chunk on every catch-all page (/terms, /login) and on /jobs/new.
// ProtectedRoute stays eager (tiny,
// used by most routes). Every other page — and the admin/job-search layouts,
// which only their own routes use — is a lazy chunk so visitors don't download
// dashboards, wizards, admin, or Stripe code to view the landing page.
import { ProtectedRoute } from '@/components/layout/ProtectedRoute'
import { PublicOnlyRoute } from '@/components/layout/PublicOnlyRoute'
import { Pending } from '@/components/ui/Pending'
// Lazy-chunk recovery (LAUNCH.md O7): after a deploy, an old tab can request a
// route chunk whose hashed filename no longer exists — the import rejects and
// the user is stranded on the Suspense spinner. On failure, force one full
// reload per session (fetches the new index + chunk names); if it still fails,
// rethrow so the router errorElement shows instead of an infinite spinner.
// Shadows React.lazy so all call sites below stay untouched.
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- mirrors React.lazy's own signature
function lazy<T extends ComponentType<any>>(factory: () => Promise<{ default: T }>) {
  return reactLazy(() =>
    factory().catch((err: unknown) => {
      const key = 'chunk-reload-attempted'
      if (!sessionStorage.getItem(key)) {
        sessionStorage.setItem(key, '1')
        window.location.reload()
        return new Promise<{ default: T }>(() => {}) // never settles; page is reloading
      }
      throw err
    }),
  )
}

// Pages export named components; map them onto React.lazy's default slot.
const Home = lazy(() => import('@/pages/Home').then((m) => ({ default: m.Home })))
const Login = lazy(() => import('@/pages/auth/Login').then((m) => ({ default: m.Login })))
const SignUp = lazy(() => import('@/pages/auth/SignUp').then((m) => ({ default: m.SignUp })))
const VerifyEmail = lazy(() =>
  import('@/pages/auth/VerifyEmail').then((m) => ({ default: m.VerifyEmail })),
)
const ConfirmEmail = lazy(() =>
  import('@/pages/auth/ConfirmEmail').then((m) => ({ default: m.ConfirmEmail })),
)
const ForgotPassword = lazy(() =>
  import('@/pages/auth/ForgotPassword').then((m) => ({ default: m.ForgotPassword })),
)
const AlertUnsubscribe = lazy(() =>
  import('@/pages/alerts/AlertUnsubscribe').then((m) => ({ default: m.AlertUnsubscribe })),
)
const ResetPassword = lazy(() =>
  import('@/pages/auth/ResetPassword').then((m) => ({ default: m.ResetPassword })),
)
const SelectRole = lazy(() =>
  import('@/pages/auth/SelectRole').then((m) => ({ default: m.SelectRole })),
)
const Suspended = lazy(() =>
  import('@/pages/auth/Suspended').then((m) => ({ default: m.Suspended })),
)
const EmployerDashboard = lazy(() =>
  import('@/pages/dashboard/EmployerDashboard').then((m) => ({ default: m.EmployerDashboard })),
)
const SeekerDashboard = lazy(() =>
  import('@/pages/dashboard/SeekerDashboard').then((m) => ({ default: m.SeekerDashboard })),
)
const JobSearchLayout = lazy(() =>
  import('@/components/layout/JobSearchLayout').then((m) => ({ default: m.JobSearchLayout })),
)
const EmployerOnboarding = lazy(() =>
  import('@/pages/onboarding/EmployerOnboarding').then((m) => ({ default: m.EmployerOnboarding })),
)
const SeekerOnboarding = lazy(() =>
  import('@/pages/onboarding/SeekerOnboarding').then((m) => ({ default: m.SeekerOnboarding })),
)
export const PostJob = lazy(() =>
  import('@/pages/jobs/PostJob').then((m) => ({ default: m.PostJob })),
)
const JobDetail = lazy(() =>
  import('@/pages/jobs/JobDetail').then((m) => ({ default: m.JobDetail })),
)
const EmployerVerification = lazy(() =>
  import('@/pages/verification/EmployerVerification').then((m) => ({
    default: m.EmployerVerification,
  })),
)
const DocumentUpload = lazy(() =>
  import('@/pages/verification/DocumentUpload').then((m) => ({ default: m.DocumentUpload })),
)
const FarmPhotoUpload = lazy(() =>
  import('@/pages/verification/FarmPhotoUpload').then((m) => ({ default: m.FarmPhotoUpload })),
)
const ForEmployers = lazy(() =>
  import('@/pages/ForEmployers').then((m) => ({ default: m.ForEmployers })),
)
const Pricing = lazy(() => import('@/pages/Pricing').then((m) => ({ default: m.Pricing })))
const JobSearch = lazy(() =>
  import('@/pages/jobs/JobSearch').then((m) => ({ default: m.JobSearch })),
)
const MyApplications = lazy(() =>
  import('@/pages/dashboard/seeker/MyApplications').then((m) => ({ default: m.MyApplications })),
)
const SavedSearches = lazy(() =>
  import('@/pages/dashboard/seeker/SavedSearches').then((m) => ({ default: m.SavedSearches })),
)
const SavedJobs = lazy(() =>
  import('@/pages/dashboard/seeker/SavedJobs').then((m) => ({ default: m.SavedJobs })),
)
const SeekerDocuments = lazy(() =>
  import('@/pages/dashboard/seeker/SeekerDocuments').then((m) => ({ default: m.SeekerDocuments })),
)
const SeekerProfile = lazy(() =>
  import('@/pages/dashboard/seeker/SeekerProfile').then((m) => ({ default: m.SeekerProfile })),
)
const ApplicantDashboard = lazy(() =>
  import('@/pages/dashboard/employer/ApplicantDashboard').then((m) => ({
    default: m.ApplicantDashboard,
  })),
)
const AdminLayout = lazy(() =>
  import('@/components/layout/AdminLayout').then((m) => ({ default: m.AdminLayout })),
)
const AdminGate = lazy(() =>
  import('@/pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminGate })),
)
const EmployerList = lazy(() =>
  import('@/pages/admin/EmployerList').then((m) => ({ default: m.EmployerList })),
)
const SeekerList = lazy(() =>
  import('@/pages/admin/SeekerList').then((m) => ({ default: m.SeekerList })),
)
const JobsManagement = lazy(() =>
  import('@/pages/admin/JobsManagement').then((m) => ({ default: m.JobsManagement })),
)
const PlacementPipeline = lazy(() =>
  import('@/pages/admin/PlacementPipeline').then((m) => ({ default: m.PlacementPipeline })),
)
const AdminRevenue = lazy(() =>
  import('@/pages/admin/AdminRevenue').then((m) => ({ default: m.AdminRevenue })),
)
const AdminDocumentsQueue = lazy(() =>
  import('@/pages/admin/AdminDocumentsQueue').then((m) => ({ default: m.AdminDocumentsQueue })),
)
const AdminSkillCoverage = lazy(() =>
  import('@/pages/admin/AdminSkillCoverage').then((m) => ({ default: m.AdminSkillCoverage })),
)
const AdminAnalytics = lazy(() =>
  import('@/pages/admin/AdminAnalytics').then((m) => ({ default: m.AdminAnalytics })),
)
const AdminLeadsStaging = lazy(() =>
  import('@/pages/admin/AdminLeadsStaging').then((m) => ({ default: m.AdminLeadsStaging })),
)
const AdminSeekerStaging = lazy(() =>
  import('@/pages/admin/AdminSeekerStaging').then((m) => ({ default: m.AdminSeekerStaging })),
)
const AdminLeads = lazy(() =>
  import('@/pages/admin/AdminLeads').then((m) => ({ default: m.AdminLeads })),
)
const AdminLeadsOutreach = lazy(() =>
  import('@/pages/admin/AdminLeadsOutreach').then((m) => ({ default: m.AdminLeadsOutreach })),
)
const Privacy = lazy(() => import('@/pages/legal/Privacy').then((m) => ({ default: m.Privacy })))
const Terms = lazy(() => import('@/pages/legal/Terms').then((m) => ({ default: m.Terms })))
const About = lazy(() => import('@/pages/About').then((m) => ({ default: m.About })))
const NotFound = lazy(() => import('@/pages/NotFound').then((m) => ({ default: m.NotFound })))

// Full-page fallback shown while a route chunk loads. Uses the shared Pending
// so chunk loads read as ordinary loading (and a fast load shows nothing).
function RouteFallback() {
  return <Pending label="Loading page" className="min-h-screen" />
}

// Each lazy element gets its own boundary so navigation only suspends the
// destination route, never the whole app shell.
export function s(element: ReactNode) {
  return <Suspense fallback={<RouteFallback />}>{element}</Suspense>
}
export function routeTable() {
  return [
    // ─── Public routes ──────────────────────────────────────────────────────────
    {
      path: '/',
      element: s(<Home />),
    },
    {
      path: '/privacy',
      element: s(<Privacy />),
    },
    {
      path: '/terms',
      element: s(<Terms />),
    },
    {
      path: '/about',
      element: s(<About />),
    },
    // PublicOnlyRoute: an authenticated visitor is bounced to their dashboard rather
    // than shown a signup form for the account they already have. See the component.
    {
      path: '/login',
      element: <PublicOnlyRoute>{s(<Login />)}</PublicOnlyRoute>,
    },
    {
      path: '/signup',
      element: <PublicOnlyRoute>{s(<SignUp />)}</PublicOnlyRoute>,
    },
    {
      path: '/auth/verify',
      element: s(<VerifyEmail />),
    },
    {
      // Path-based token exchange — the email templates link here so the token never sits
      // after an `=` in the message body (the QP double-decode corruption; see ConfirmEmail).
      path: '/auth/confirm/:type/:tokenHash',
      element: s(<ConfirmEmail />),
    },
    {
      path: '/forgot-password',
      element: s(<ForgotPassword />),
    },
    {
      // L-24: job-alert unsubscribe. Signed out by design; the token in ?token= is the auth.
      path: '/alerts/unsubscribe',
      element: s(<AlertUnsubscribe />),
    },
    {
      path: '/auth/reset',
      element: s(<ResetPassword />),
    },
    {
      path: '/auth/select-role',
      element: s(<SelectRole />),
    },
    {
      // Phase 21 Track B — gate page for suspended users (isActive=false). MUST NOT
      // be wrapped in ProtectedRoute; user has a session but is blocked from
      // dashboards by ProtectedRoute's isActive guard, which redirects HERE.
      // Wrapping would cause infinite redirect.
      path: '/suspended',
      element: s(<Suspended />),
    },

    // ─── Jobs ───────────────────────────────────────────────────────────────────
    // NOTE: /jobs/new MUST be declared before /jobs/:id to prevent React Router
    // from treating "new" as a dynamic :id param.
    {
      path: '/for-employers',
      element: s(<ForEmployers />),
    },
    {
      path: '/pricing',
      element: s(<Pricing />),
    },
    {
      // /jobs uses JobSearchLayout — Nav header only, no dashboard sidebar.
      // Job search has its own page-internal filter sidebar; a second left-rail
      // (DashboardLayout's Sidebar) would conflict architecturally. Pattern
      // matches Seek's job-search layout. Originally wrapped in DashboardLayout
      // hideSidebar (commit eb7e2f1, 2026-05-04 morning) but that introduced
      // max-w + p-6 layout constraints that conflicted with JobSearch's flex split.
      path: '/jobs',
      element: s(
        <JobSearchLayout>
          <JobSearch />
        </JobSearchLayout>,
      ),
    },
    {
      path: '/jobs/new',
      element: <ProtectedRoute requiredRole="employer">{s(<PostJob />)}</ProtectedRoute>,
    },
    {
      path: '/jobs/:id/edit',
      element: <ProtectedRoute requiredRole="employer">{s(<PostJob />)}</ProtectedRoute>,
    },
    {
      // PUBLIC — no ProtectedRoute wrapper. Component handles auth-gated views internally.
      // v13 port: wrapped in PublicShell. Before this, /jobs/:id rendered with NO
      // navigation chrome at all -- a visitor landing on a shared job link had no
      // way into the rest of the site.
      path: '/jobs/:id',
      element: s(
        <PublicShell>
          <JobDetail />
        </PublicShell>,
      ),
    },

    // ─── Employer dashboard & verification ──────────────────────────────────────
    // NOTE: /dashboard/employer/jobs/:id/applicants MUST be before /dashboard/employer
    {
      path: '/dashboard/employer/jobs/:id/applicants',
      element: <ProtectedRoute requiredRole="employer">{s(<ApplicantDashboard />)}</ProtectedRoute>,
    },
    {
      path: '/dashboard/employer',
      element: <ProtectedRoute requiredRole="employer">{s(<EmployerDashboard />)}</ProtectedRoute>,
    },
    {
      path: '/dashboard/employer/verification',
      element: (
        <ProtectedRoute requiredRole="employer">{s(<EmployerVerification />)}</ProtectedRoute>
      ),
    },
    {
      path: '/dashboard/employer/verification/documents',
      element: <ProtectedRoute requiredRole="employer">{s(<DocumentUpload />)}</ProtectedRoute>,
    },
    {
      path: '/dashboard/employer/verification/photos',
      element: <ProtectedRoute requiredRole="employer">{s(<FarmPhotoUpload />)}</ProtectedRoute>,
    },

    // ─── Seeker dashboard ───────────────────────────────────────────────────────
    // NOTE: /dashboard/seeker/applications MUST be before /dashboard/seeker to prevent
    // React Router from treating the sub-path as a nested match on the parent.
    {
      path: '/dashboard/seeker/applications',
      element: <ProtectedRoute requiredRole="seeker">{s(<MyApplications />)}</ProtectedRoute>,
    },
    {
      path: '/dashboard/seeker/saved-searches',
      element: <ProtectedRoute requiredRole="seeker">{s(<SavedSearches />)}</ProtectedRoute>,
    },
    {
      path: '/dashboard/seeker/saved',
      element: <ProtectedRoute requiredRole="seeker">{s(<SavedJobs />)}</ProtectedRoute>,
    },
    {
      path: '/dashboard/seeker/documents',
      element: <ProtectedRoute requiredRole="seeker">{s(<SeekerDocuments />)}</ProtectedRoute>,
    },
    {
      path: '/dashboard/seeker/profile',
      element: <ProtectedRoute requiredRole="seeker">{s(<SeekerProfile />)}</ProtectedRoute>,
    },
    {
      path: '/dashboard/seeker',
      element: <ProtectedRoute requiredRole="seeker">{s(<SeekerDashboard />)}</ProtectedRoute>,
    },

    // ─── Onboarding ─────────────────────────────────────────────────────────────
    {
      path: '/onboarding/employer',
      element: <ProtectedRoute requiredRole="employer">{s(<EmployerOnboarding />)}</ProtectedRoute>,
    },
    {
      path: '/onboarding/seeker',
      element: <ProtectedRoute requiredRole="seeker">{s(<SeekerOnboarding />)}</ProtectedRoute>,
    },

    // ─── Admin (super admin dashboard, Phase 20) ────────────────────────────────
    // /admin/* routes are gated by ProtectedRoute requiredRole="admin". The actual
    // security boundary is the SECURITY DEFINER RPC layer (migration 023) — every
    // admin_* RPC validates get_user_role(auth.uid()) = 'admin' server-side, so
    // even a DevTools bypass of the frontend gate cannot exfiltrate data.
    {
      path: '/admin',
      element: s(<AdminGate />),
    },
    {
      path: '/admin/employers',
      element: (
        <ProtectedRoute requiredRole="admin">
          {s(
            <AdminLayout>
              <EmployerList />
            </AdminLayout>,
          )}
        </ProtectedRoute>
      ),
    },
    {
      path: '/admin/seekers',
      element: (
        <ProtectedRoute requiredRole="admin">
          {s(
            <AdminLayout>
              <SeekerList />
            </AdminLayout>,
          )}
        </ProtectedRoute>
      ),
    },
    {
      path: '/admin/jobs',
      element: (
        <ProtectedRoute requiredRole="admin">
          {s(
            <AdminLayout>
              <JobsManagement />
            </AdminLayout>,
          )}
        </ProtectedRoute>
      ),
    },
    {
      path: '/admin/placements',
      element: (
        <ProtectedRoute requiredRole="admin">
          {s(
            <AdminLayout>
              <PlacementPipeline />
            </AdminLayout>,
          )}
        </ProtectedRoute>
      ),
    },
    {
      // Phase 2 Task 2.4 — revenue reconciliation: invoiced vs paid vs overdue.
      path: '/admin/revenue',
      element: (
        <ProtectedRoute requiredRole="admin">
          {s(
            <AdminLayout>
              <AdminRevenue />
            </AdminLayout>,
          )}
        </ProtectedRoute>
      ),
    },
    {
      // Phase 21 Track B (plan 21-07) — admin doc verification queue.
      // ProtectedRoute requiredRole="admin" wraps AdminLayout — same pattern as
      // sibling /admin/* routes; SECURITY DEFINER RPCs (migration 033) are the
      // load-bearing server-side gate. Email side-effect is best-effort via
      // supabase.functions.invoke('send-document-status-email').
      path: '/admin/documents',
      element: (
        <ProtectedRoute requiredRole="admin">
          {s(
            <AdminLayout>
              <AdminDocumentsQueue />
            </AdminLayout>,
          )}
        </ProtectedRoute>
      ),
    },
    {
      // Phase 23 plan 23-02 — admin skill coverage analytics at /admin/skills.
      // Renders admin_skill_coverage RPC (migration 034) via AdminTable.
      // SECURITY DEFINER RPC is the server-side gate; ProtectedRoute is the
      // client-side guard (requiredRole="admin").
      path: '/admin/skills',
      element: (
        <ProtectedRoute requiredRole="admin">
          {s(
            <AdminLayout>
              <AdminSkillCoverage />
            </AdminLayout>,
          )}
        </ProtectedRoute>
      ),
    },
    {
      // Founder analytics dashboard (PHASE-ANALYTICS-DESIGN.md, 2026-06-11).
      // Access tier: existing admin role per operator decision; server-side
      // gate is the admin_analytics_* SECURITY DEFINER RPCs (migration 039).
      path: '/admin/analytics',
      element: (
        <ProtectedRoute requiredRole="admin">
          {s(
            <AdminLayout>
              <AdminAnalytics />
            </AdminLayout>,
          )}
        </ProtectedRoute>
      ),
    },
    {
      // Leads pipeline L0 (PHASE-LEADS-DESIGN). NOTE: /admin/leads/staging
      // declared BEFORE /admin/leads (React Router ordering convention used
      // throughout this table). Server-side gate: admin_lead* SECURITY DEFINER
      // RPCs (migration 041), corrected-037 grants.
      path: '/admin/leads/staging',
      element: (
        <ProtectedRoute requiredRole="admin">
          {s(
            <AdminLayout>
              <AdminLeadsStaging />
            </AdminLayout>,
          )}
        </ProtectedRoute>
      ),
    },
    {
      // Seeker staging — sibling of /admin/leads/staging, same lead_staging table
      // filtered to type='seeker'. Sub-path declared BEFORE /admin/leads.
      path: '/admin/leads/seekers',
      element: (
        <ProtectedRoute requiredRole="admin">
          {s(
            <AdminLayout>
              <AdminSeekerStaging />
            </AdminLayout>,
          )}
        </ProtectedRoute>
      ),
    },
    {
      // Lane B outreach queue (Phase 1). Sub-path declared BEFORE /admin/leads.
      path: '/admin/leads/outreach',
      element: (
        <ProtectedRoute requiredRole="admin">
          {s(
            <AdminLayout>
              <AdminLeadsOutreach />
            </AdminLayout>,
          )}
        </ProtectedRoute>
      ),
    },
    {
      path: '/admin/leads',
      element: (
        <ProtectedRoute requiredRole="admin">
          {s(
            <AdminLayout>
              <AdminLeads />
            </AdminLayout>,
          )}
        </ProtectedRoute>
      ),
    },

    // ─── Catch-all 404 (must stay last) ─────────────────────────────────────────
    {
      path: '*',
      element: s(<NotFound />),
    },
  ]
}
