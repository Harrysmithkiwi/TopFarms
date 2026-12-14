import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { StepIndicator } from '@/components/ui/StepIndicator'
import { LivePreviewSidebar } from '@/components/ui/LivePreviewSidebar'
import { supabase } from '@/lib/supabase'
import { reportError } from '@/lib/observability'
import { useAuth } from '@/hooks/useAuth'
import { isSessionExpiredError, useWizard } from '@/hooks/useWizard'
import { computeJobCompleteness } from '@/lib/wizardUtils'
import { JobStep1Basics } from './steps/JobStep1Basics'
import { JobStep2FarmDetails } from './steps/JobStep2FarmDetails'
import { JobStep3Skills } from './steps/JobStep3Skills'
import { JobStep4Compensation } from './steps/JobStep4Compensation'
import { JobStep5Description } from './steps/JobStep5Description'
import { JobStep6Preview } from './steps/JobStep6Preview'
import { JobStep7Confirm } from './steps/JobStep7Confirm'
import { JobStep8Success } from './steps/JobStep8Success'
import { ErrorState } from '@/components/ui/ErrorState'
import { Pending } from '@/components/ui/Pending'
import { Shimmer } from '@/components/ui/Skeleton'
import { buttonClasses } from '@/components/ui/buttonClasses'
import { SHED_TYPES, labelFrom } from '@/types/domain'
import { usePageMeta } from '@/lib/usePageMeta'
import { formatPay, type PayUnit } from '@/lib/formatPay'

const STEP_LABELS = [
  'Basics',
  'Farm details',
  'Skills',
  'Compensation',
  'Description',
  'Preview',
  'Publish',
  'Done',
]

const TOTAL_STEPS = 8

export interface JobPostingData {
  // Step 1
  title?: string
  sector?: string
  role_type?: string
  contract_type?: 'permanent' | 'contract' | 'casual'
  start_date?: string
  region?: string
  // Step 2 (existing + new)
  shed_type?: string[]
  herd_size_min?: number
  herd_size_max?: number
  visa_sponsorship?: boolean
  couples_welcome?: boolean
  accommodation?: {
    available: boolean
    type?: string
    pets?: boolean
    couples?: boolean
    family?: boolean
    utilities_included?: boolean
  }
  breed?: string
  milking_frequency?: string
  calving_system?: string
  farm_area_ha?: number
  nearest_town?: string
  distance_from_town_km?: string
  // Step 3 (new)
  min_dairy_experience?: string
  seniority_level?: string
  qualifications?: string[]
  visa_requirements?: string[]
  // Step 4 (existing + new)
  salary_min?: number
  salary_max?: number
  /** `hour` only while contract_type is casual (Q53). */
  pay_unit?: PayUnit
  benefits?: string[]
  pay_frequency?: string
  on_call_allowance?: boolean
  hours_min?: number
  hours_max?: number
  weekend_roster?: string
  // Step 5 (existing)
  description_overview?: string
  description_daytoday?: string
  description_offer?: string
  description_ideal?: string
}

export interface EmployerProfileDefaults {
  id?: string // employer_profiles.id (UUID) — required for jobs FK
  region?: string
  farm_name?: string
  farm_type?: string
  shed_type?: string[]
  herd_size?: number
  accommodation_available?: boolean
  accommodation_type?: string
}

/** A cleared answer ('' from an emptied input or select) is saved as null, not as an empty
 *  string the matcher and the listing would both read as an answer. */
function orNull<T>(v: T | '' | undefined | null): T | null {
  return v === '' || v === undefined ? null : v
}

/** First load: the wizard's own shape (title, steps, card), announced once. Same shape as the
 *  onboarding wizard's (EmployerOnboarding.tsx). */
function WizardSkeleton({ label }: { label: string }) {
  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <span role="status" aria-live="polite" className="sr-only">
        {label}
      </span>
      <div aria-hidden="true" className="space-y-8">
        <Shimmer className="rounded-8 h-8 w-1/2" />
        <Shimmer className="h-8 w-full rounded-full" />
        <div className="bg-surface border-border rounded-16 space-y-4 border p-6 shadow-sm">
          <Shimmer className="rounded-8 h-6 w-1/2" />
          <Shimmer className="rounded-12 h-12 w-full" />
          <Shimmer className="rounded-12 h-12 w-full" />
          <Shimmer className="rounded-12 h-12 w-3/4" />
        </div>
      </div>
    </div>
  )
}

/** Step 8's "Post a job" links to /jobs/new, which is where the router already thinks it is
 *  (the draft's /edit URL is a replaceState). Keying on the history entry starts a fresh
 *  wizard instead of leaving the employer on the success screen. */
export function PostJob() {
  const location = useLocation()
  return <PostJobWizard key={location.key} />
}

function PostJobWizard() {
  const { session } = useAuth()
  const navigate = useNavigate()
  const { id: urlJobId } = useParams<{ id: string }>()

  const [jobId, setJobId] = useState<string | null>(urlJobId ?? null)
  const [jobData, setJobData] = useState<JobPostingData>({})
  const [employerProfile, setEmployerProfile] = useState<EmployerProfileDefaults>({})
  const [loading, setLoading] = useState(true)
  // Phase 5.6 — a failed profile fetch is not "no profile". Falling through
  // here treats an unknown as a known and misroutes the user.
  const [profileError, setProfileError] = useState(false)
  const [reloadNonce, setReloadNonce] = useState(0)
  // W5-post-job-09: an edit whose job fails to load, or is not this employer's, used to toast and
  // then render an empty Basics form bound to that id, whose save updated zero rows silently.
  const [jobLoadError, setJobLoadError] = useState<'failed' | 'missing' | null>(null)
  const [saving, setSaving] = useState(false)
  // A ref, not state: two clicks in one frame both see `saving === false`, and each ran an
  // insert, creating two drafts (same fix as the onboarding wizard, W3-employer-onboarding-06).
  const inFlight = useRef(false)
  const [sessionExpired, setSessionExpired] = useState(false)

  const wizard = useWizard({ totalSteps: TOTAL_STEPS })

  // Load employer profile and optionally an existing draft job on mount
  useEffect(() => {
    async function load() {
      if (!session?.user) {
        setLoading(false)
        return
      }

      // Load employer profile for pre-filling and onboarding check.
      // Explicit column list — migration 059 revokes client SELECT on
      // stripe_customer_id, so a '*' select would 42501 for the whole row.
      const { data: profile, error: profileError } = await supabase
        .from('employer_profiles')
        .select(
          'id, onboarding_complete, onboarding_step, region, farm_name, farm_type, shed_type, herd_size, accommodation_available, accommodation_type',
        )
        .eq('user_id', session.user.id)
        .single()

      if (profileError && profileError.code !== 'PGRST116') {
        reportError('post job: load employer profile', profileError)
        setProfileError(true)
        setLoading(false)
        return
      }

      // No profile row at all (a brand-new employer who came straight here —
      // e.g. the logged-out "Post a job" → login → return-to path) is the same
      // situation as incomplete onboarding, and MUST hit the same gate. It
      // used to fall through into the wizard, where every save needs
      // employer_profiles.id and step 1 dead-ended on "Employer profile not
      // loaded. Please refresh and try again" — a refresh that could never fix it.
      if (!profile || !profile.onboarding_complete) {
        // ONBOARD-EMP-CTA-01 self-heal instrumentation. If the user has
        // walked the wizard to Step 8 (onboarding_step >= 7) but the flag
        // didn't flip, they're in the pre-fix soft loop. Log loudly so we
        // notice any persistence regression of the finalize effect.
        if (profile && (profile.onboarding_step ?? 0) >= 7) {
          console.warn(
            `[ONBOARD-EMP-CTA-01] employer_profile=${profile.id} hit /jobs/new gate with ` +
              `onboarding_step=${profile.onboarding_step} but onboarding_complete=false. ` +
              `Step8Complete finalize effect may have regressed — soft loop imminent.`,
          )
        }
        toast.error('Complete your farm profile first')
        navigate('/onboarding/employer')
        return
      }

      setEmployerProfile({
        id: profile.id, // employer_profiles.id used as employer_id FK in jobs table
        region: profile.region,
        farm_name: profile.farm_name,
        farm_type: profile.farm_type,
        shed_type: profile.shed_type,
        herd_size: profile.herd_size,
        accommodation_available: profile.accommodation_available,
        accommodation_type: profile.accommodation_type,
      })

      // If editing existing draft, load it (no profile row → nothing to edit)
      if (urlJobId && profile) {
        const { data: job, error: jobError } = await supabase
          .from('jobs')
          .select('*')
          .eq('id', urlJobId)
          .eq('employer_id', profile.id)
          .single()

        if (jobError) {
          // PGRST116 = no row: the id does not exist or belongs to another employer.
          if (jobError.code === 'PGRST116') {
            setJobLoadError('missing')
          } else {
            reportError('post job: load draft', jobError)
            setJobLoadError('failed')
          }
        } else if (job) {
          const acc = job.accommodation as JobPostingData['accommodation'] | null
          setJobData({
            title: job.title,
            sector: job.sector,
            role_type: job.role_type,
            contract_type: job.contract_type,
            start_date: job.start_date,
            region: job.region,
            shed_type: job.shed_type,
            herd_size_min: job.herd_size_min,
            herd_size_max: job.herd_size_max,
            visa_sponsorship: job.visa_sponsorship,
            couples_welcome: job.couples_welcome,
            accommodation: acc ?? undefined,
            salary_min: job.salary_min,
            salary_max: job.salary_max,
            pay_unit: job.pay_unit,
            benefits: job.benefits,
            description_overview: job.description_overview,
            description_daytoday: job.description_daytoday,
            description_offer: job.description_offer,
            description_ideal: job.description_ideal,
            // Phase 8 new fields
            breed: job.breed,
            milking_frequency: job.milking_frequency,
            calving_system: job.calving_system,
            farm_area_ha: job.farm_area_ha,
            nearest_town: job.nearest_town,
            distance_from_town_km: job.distance_from_town_km,
            min_dairy_experience: job.min_dairy_experience,
            seniority_level: job.seniority_level,
            qualifications: job.qualifications,
            visa_requirements: job.visa_requirements,
            pay_frequency: job.pay_frequency,
            on_call_allowance: job.on_call_allowance,
            hours_min: job.hours_min,
            hours_max: job.hours_max,
            weekend_roster: job.weekend_roster,
          })
          // Resume past Basics if we already have them. goToStep, not a captured
          // initialStep: this runs after the fetch, i.e. after first render, which is
          // exactly when the old option stopped having any effect.
          if (job.title && job.sector) {
            wizard.goToStep(1)
          }
        }
      }

      setLoading(false)
    }

    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user?.id, reloadNonce])

  /** Runs one save with the double-submit guard and the expired-session check. Returns true
   *  when the save went through. */
  async function guardedSave(save: () => Promise<boolean>) {
    if (inFlight.current) return
    if (!session?.user) {
      setSessionExpired(true)
      return
    }
    inFlight.current = true
    setSaving(true)
    try {
      if (await save()) {
        setSessionExpired(false)
        wizard.nextStep()
      }
    } finally {
      inFlight.current = false
      setSaving(false)
    }
  }

  /** False when the save failed; says why. */
  function saveFailed(
    error: { code?: string; message?: string } | null,
    where: string,
    msg: string,
  ) {
    if (!error) return false
    if (isSessionExpiredError(error)) {
      setSessionExpired(true)
    } else if (error.code === '23514' && error.message?.includes('jobs_salary_min_unless_casual')) {
      // Migration 122: a listing that is not a draft cannot be permanent or fixed term with no
      // minimum salary. Reached by changing a live casual listing's type at step 1.
      toast.error(
        'Permanent and fixed-term jobs need a minimum salary. Keep this job as casual, add a yearly minimum under Compensation, then change the job type.',
      )
    } else {
      toast.error(msg)
      reportError(where, error)
    }
    return true
  }

  function handleStep1Complete(stepData: Partial<JobPostingData>) {
    return guardedSave(() => saveStep1(stepData))
  }

  async function saveStep1(stepData: Partial<JobPostingData>): Promise<boolean> {
    const updatedData = { ...jobData, ...stepData }
    // Hourly pay is casual-only (Q53, jobs_pay_unit_casual_only). Moving an hourly draft off
    // casual drops the hourly figures rather than letting a 28 stand as $28 a year.
    const dropHourly = updatedData.contract_type !== 'casual' && updatedData.pay_unit === 'hour'
    if (dropHourly) {
      updatedData.pay_unit = 'year'
      updatedData.salary_min = undefined
      updatedData.salary_max = undefined
    }
    setJobData(updatedData)

    if (!jobId) {
      // First submission — INSERT new draft job
      // employer_id must be employer_profiles.id (UUID), not auth.users.id
      if (!employerProfile.id) {
        toast.error('Employer profile not loaded. Please refresh and try again.')
        return false
      }

      const { data, error } = await supabase
        .from('jobs')
        .insert({
          employer_id: employerProfile.id,
          source: 'direct',
          status: 'draft',
          title: updatedData.title,
          sector: updatedData.sector,
          role_type: updatedData.role_type,
          contract_type: updatedData.contract_type,
          start_date: updatedData.start_date || null,
          region: updatedData.region,
        })
        .select('id')
        .single()

      if (
        saveFailed(
          error,
          'post job step 1: insert draft',
          'Failed to create job draft. Please try again.',
        )
      ) {
        return false
      }
      if (!data) return false

      setJobId(data.id)
      // Update the URL without navigating: /jobs/new and /jobs/:id/edit are separate route
      // entries, so navigate() would remount this wizard and refetch it mid-flow. A reload of
      // the new URL resumes the draft through the edit load above.
      window.history.replaceState(window.history.state, '', `/jobs/${data.id}/edit`)
    } else {
      // Editing existing draft — UPDATE step 1 fields
      const { error } = await supabase
        .from('jobs')
        .update({
          title: updatedData.title,
          sector: updatedData.sector,
          role_type: updatedData.role_type,
          contract_type: updatedData.contract_type,
          start_date: updatedData.start_date || null,
          region: updatedData.region,
          ...(dropHourly && { pay_unit: 'year', salary_min: null, salary_max: null }),
        })
        .eq('id', jobId)

      if (saveFailed(error, 'post job step 1: update draft', 'Failed to save. Please try again.')) {
        return false
      }
    }
    return true
  }

  function handleStepComplete(stepData: Partial<JobPostingData>) {
    if (!jobId) return
    return guardedSave(() => saveStep(jobId, stepData))
  }

  async function saveStep(id: string, stepData: Partial<JobPostingData>): Promise<boolean> {
    const updatedData = { ...jobData, ...stepData }
    setJobData(updatedData)

    const { error } = await supabase
      .from('jobs')
      .update({
        shed_type: updatedData.shed_type,
        herd_size_min: updatedData.herd_size_min ?? null,
        herd_size_max: updatedData.herd_size_max ?? null,
        visa_sponsorship: updatedData.visa_sponsorship ?? false,
        couples_welcome: updatedData.couples_welcome ?? false,
        // Accommodation off saves `{ available: false }` alone: the type and the four details
        // were kept by the form while hidden and rode along onto a listing that has no housing.
        accommodation: updatedData.accommodation
          ? updatedData.accommodation.available
            ? updatedData.accommodation
            : { available: false }
          : null,
        salary_min: updatedData.salary_min ?? null,
        salary_max: updatedData.salary_max ?? null,
        pay_unit: updatedData.pay_unit ?? 'year',
        benefits: updatedData.benefits ?? null,
        description_overview: orNull(updatedData.description_overview),
        description_daytoday: orNull(updatedData.description_daytoday),
        description_offer: orNull(updatedData.description_offer),
        description_ideal: orNull(updatedData.description_ideal),
        // Phase 8 new fields:
        breed: orNull(updatedData.breed),
        milking_frequency: orNull(updatedData.milking_frequency),
        calving_system: orNull(updatedData.calving_system),
        farm_area_ha: updatedData.farm_area_ha ?? null,
        nearest_town: orNull(updatedData.nearest_town),
        distance_from_town_km: orNull(updatedData.distance_from_town_km),
        min_dairy_experience: orNull(updatedData.min_dairy_experience),
        seniority_level: orNull(updatedData.seniority_level),
        qualifications: updatedData.qualifications ?? null,
        visa_requirements: updatedData.visa_requirements ?? null,
        pay_frequency: orNull(updatedData.pay_frequency),
        on_call_allowance: updatedData.on_call_allowance ?? false,
        hours_min: updatedData.hours_min ?? null,
        hours_max: updatedData.hours_max ?? null,
        weekend_roster: orNull(updatedData.weekend_roster),
      })
      .eq('id', id)

    return !saveFailed(error, 'post job: save step', 'Failed to save. Please try again.')
  }

  const currentStep = wizard.currentStep
  // The title says where the employer is: posting, editing a listing they already have, or done.
  const title =
    currentStep === TOTAL_STEPS - 1
      ? 'Your job is live'
      : urlJobId
        ? 'Edit your listing'
        : 'Post a job'
  usePageMeta(`${title} | TopFarms`)

  function retry() {
    setProfileError(false)
    setJobLoadError(null)
    // Back to the skeleton, so a retry never flashes an empty form before the refetch lands.
    setLoading(true)
    setReloadNonce((n) => n + 1)
  }

  if (profileError) {
    return (
      <DashboardLayout>
        <ErrorState message="We could not load your farm profile" onRetry={retry} />
      </DashboardLayout>
    )
  }

  if (loading) {
    return (
      <DashboardLayout>
        <WizardSkeleton label={urlJobId ? 'Loading your listing' : 'Loading'} />
      </DashboardLayout>
    )
  }

  if (jobLoadError === 'failed') {
    return (
      <DashboardLayout>
        <ErrorState message="We could not load this listing" onRetry={retry} />
      </DashboardLayout>
    )
  }

  if (jobLoadError === 'missing') {
    return (
      <DashboardLayout>
        <div className="mx-auto max-w-2xl space-y-4 py-12 text-center">
          <h1 className="font-display text-brand-900 text-display-m font-black">
            We could not find this listing
          </h1>
          <p className="text-text-muted text-sm">
            It may have been removed, or it belongs to another account.
          </p>
          <Link to="/dashboard/employer" className={buttonClasses({ variant: 'primary' })}>
            Back to dashboard
          </Link>
        </div>
      </DashboardLayout>
    )
  }

  // Show LivePreviewSidebar for steps 2-5 (currentStep 1-4)
  const showSidebar = currentStep >= 1 && currentStep <= 4

  return (
    <DashboardLayout>
      <div className={showSidebar ? 'mx-auto max-w-5xl space-y-8' : 'mx-auto max-w-2xl space-y-8'}>
        {/* Header. The save indicator sits beside the title, not above the step, so it
            appearing never pushes the form down (as in the onboarding wizard). */}
        <div className="flex items-center justify-between gap-4">
          <h1 className="font-display text-brand-900 text-display-m font-black">{title}</h1>
          <Pending variant="inline" active={saving} label="Saving…" showLabel />
        </div>

        {/* Step indicator */}
        <StepIndicator currentStep={currentStep} totalSteps={TOTAL_STEPS} labels={STEP_LABELS} />

        {/* Step content — grid layout with sidebar for steps 2-5 */}
        <div
          className={
            showSidebar ? 'grid grid-cols-1 items-start gap-8 lg:grid-cols-[1fr_320px]' : ''
          }
        >
          <div className="bg-surface border-border rounded-16 border p-6 shadow-sm">
            {sessionExpired && (
              <div
                role="alert"
                className="bg-danger-bg text-danger-text-on-bg rounded-12 mb-6 px-4 py-3 text-sm"
              >
                Your session has expired, so this step was not saved. Your earlier steps are kept.{' '}
                <Link
                  to="/login"
                  className="focus-visible:outline-brand font-bold underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  Sign in again
                </Link>
              </div>
            )}

            {currentStep === 0 && (
              <JobStep1Basics
                pending={saving}
                onComplete={handleStep1Complete}
                defaultValues={{
                  title: jobData.title,
                  sector: jobData.sector,
                  role_type: jobData.role_type,
                  contract_type: jobData.contract_type,
                  start_date: jobData.start_date,
                  region: jobData.region ?? employerProfile.region,
                }}
              />
            )}

            {currentStep === 1 && (
              <JobStep2FarmDetails
                pending={saving}
                onComplete={(data) => handleStepComplete(data)}
                onBack={() => wizard.prevStep()}
                sector={jobData.sector}
                defaultValues={{
                  shed_type: jobData.shed_type ?? employerProfile.shed_type,
                  herd_size_min: jobData.herd_size_min,
                  herd_size_max: jobData.herd_size_max ?? employerProfile.herd_size,
                  visa_sponsorship: jobData.visa_sponsorship ?? false,
                  couples_welcome: jobData.couples_welcome ?? false,
                  accommodation:
                    jobData.accommodation ??
                    (employerProfile.accommodation_available !== undefined
                      ? {
                          available: employerProfile.accommodation_available ?? false,
                          type: employerProfile.accommodation_type,
                        }
                      : undefined),
                  breed: jobData.breed,
                  milking_frequency: jobData.milking_frequency,
                  calving_system: jobData.calving_system,
                  farm_area_ha: jobData.farm_area_ha,
                  nearest_town: jobData.nearest_town,
                  distance_from_town_km: jobData.distance_from_town_km,
                }}
              />
            )}

            {currentStep === 2 && jobId && (
              <JobStep3Skills
                pending={saving}
                jobId={jobId}
                sector={jobData.sector ?? 'dairy'}
                defaultValues={{
                  min_dairy_experience: jobData.min_dairy_experience,
                  seniority_level: jobData.seniority_level,
                  qualifications: jobData.qualifications,
                  visa_requirements: jobData.visa_requirements,
                }}
                onComplete={(data) => handleStepComplete(data as Partial<JobPostingData>)}
                onBack={() => wizard.prevStep()}
              />
            )}

            {currentStep === 3 && (
              <JobStep4Compensation
                pending={saving}
                onComplete={(data) => handleStepComplete(data)}
                onBack={() => wizard.prevStep()}
                contractType={jobData.contract_type}
                defaultValues={{
                  salary_min: jobData.salary_min,
                  salary_max: jobData.salary_max,
                  pay_unit: jobData.pay_unit ?? 'year',
                  benefits: jobData.benefits ?? [],
                  pay_frequency: jobData.pay_frequency,
                  on_call_allowance: jobData.on_call_allowance,
                  hours_min: jobData.hours_min,
                  hours_max: jobData.hours_max,
                  weekend_roster: jobData.weekend_roster,
                }}
              />
            )}

            {currentStep === 4 && (
              <JobStep5Description
                pending={saving}
                onComplete={(data) => handleStepComplete(data)}
                onBack={() => wizard.prevStep()}
                defaultValues={{
                  description_overview: jobData.description_overview,
                  description_daytoday: jobData.description_daytoday,
                  description_offer: jobData.description_offer,
                  description_ideal: jobData.description_ideal,
                }}
              />
            )}

            {currentStep === 5 && jobId && (
              <JobStep6Preview
                jobId={jobId}
                onComplete={() => wizard.nextStep()}
                onBack={() => wizard.prevStep()}
                onGoToStep={(step) => wizard.goToStep(step)}
              />
            )}

            {currentStep === 6 && jobId && (
              <JobStep7Confirm
                jobId={jobId}
                onComplete={() => wizard.nextStep()}
                onBack={() => wizard.prevStep()}
              />
            )}

            {currentStep === 7 && jobId && <JobStep8Success jobId={jobId} />}
          </div>

          {showSidebar && (
            <div className="hidden lg:block">
              <LivePreviewSidebar
                completenessPercent={computeJobCompleteness(jobData)}
                miniCard={
                  jobData.title
                    ? {
                        title: jobData.title,
                        farmName: employerProfile.farm_name ?? '',
                        location: jobData.region ?? '',
                        salaryRange:
                          formatPay(jobData.salary_min, jobData.salary_max, jobData.pay_unit) ??
                          undefined,
                        tags: [
                          ...(jobData.shed_type ?? []).map((s) => labelFrom(SHED_TYPES, s)),
                          ...(jobData.accommodation?.available ? ['Accommodation'] : []),
                        ].filter(Boolean),
                      }
                    : undefined
                }
                matchCriteria={{
                  region: jobData.region,
                  shedTypes: jobData.shed_type,
                  hasAccommodation: jobData.accommodation?.available,
                }}
              />
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  )
}
