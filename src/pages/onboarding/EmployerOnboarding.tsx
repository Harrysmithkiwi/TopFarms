import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { toast } from 'sonner'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { StepIndicator } from '@/components/ui/StepIndicator'
import { supabase } from '@/lib/supabase'
import { reportError } from '@/lib/observability'
import { useAuth } from '@/hooks/useAuth'
import { isSessionExpiredError, useWizard } from '@/hooks/useWizard'
import { usePageMeta } from '@/lib/usePageMeta'
import type { FarmType } from '@/types/domain'
import { Step1FarmType } from './steps/Step1FarmType'
import { Step2FarmDetails } from './steps/Step2FarmDetails'
import { Step3Culture } from './steps/Step3Culture'
import { Step4Accommodation } from './steps/Step4Accommodation'
import { Step5Verification } from './steps/Step5Verification'
import { Step6Pricing } from './steps/Step6Pricing'
import { Step7Preview } from './steps/Step7Preview'
import { Step8Complete } from './steps/Step8Complete'
import { ErrorState } from '@/components/ui/ErrorState'
import { Pending } from '@/components/ui/Pending'
import { Shimmer } from '@/components/ui/Skeleton'

const STEP_LABELS = [
  'Farm type',
  'Farm details',
  'Culture',
  'Work and accommodation',
  'Verification',
  'Pricing',
  'Preview',
  'Complete',
]

const TOTAL_STEPS = 8
const PREVIEW_STEP = 6

// Profile data accumulated across steps
export interface EmployerProfileData {
  // Existing fields
  // Legacy single-select; constrained to the Step1FarmType zod enum (NOT the
  // wider FarmType union in domain.ts, which backs the farm_types array).
  farm_type?: FarmType
  farm_name?: string
  region?: string
  herd_size?: number | null
  shed_type?: string[]
  milking_frequency?: string | null
  breed?: string | null
  property_size_ha?: number | null
  ownership_type?: string[]
  culture_description?: string
  team_size?: number
  about_farm?: string
  accommodation_available?: boolean
  accommodation_type?: string | null
  // Phase 8 array form (013 dropped the four pre-013 booleans; this is the canonical shape)
  accommodation_extras?: string[]
  // Phase 8 new fields:
  farm_types?: string[]
  nearest_town?: string
  distance_from_town_km?: string
  calving_system?: string | null
  career_development?: string[]
  hiring_frequency?: string
  couples_welcome?: boolean
  partner_role?: string | null
  vehicle_provided?: boolean
  vehicle_types?: string[]
  broadband_available?: boolean
  salary_min?: number
  salary_max?: number
  inz_accredited?: boolean
  inz_accreditation_expires?: string | null
}

/** First load: the wizard's own shape (title, steps, card), announced once. */
function WizardSkeleton({ label }: { label: string }) {
  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <span role="status" aria-live="polite" className="sr-only">
        {label}
      </span>
      <div aria-hidden="true" className="space-y-8">
        <Shimmer className="rounded-8 h-8 w-2/3" />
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

export function EmployerOnboarding() {
  const { session } = useAuth()
  // Step 8's "Edit profile" navigates to this same route. That does not remount the page, so
  // the load below keys on the history entry and re-runs (W3-employer-onboarding-02).
  const location = useLocation()
  const [profileData, setProfileData] = useState<EmployerProfileData>({})
  const [loading, setLoading] = useState(true)
  // Phase 5.6 — a failed profile fetch is not "no profile". Falling through
  // here treats an unknown as a known and misroutes the user.
  const [profileError, setProfileError] = useState(false)
  const [reloadNonce, setReloadNonce] = useState(0)
  const [saving, setSaving] = useState(false)
  // A ref, not state: two clicks in one frame both see `saving === false`, and each ran an
  // upsert and a nextStep(), landing the user two steps ahead (W3-employer-onboarding-06).
  const inFlight = useRef(false)
  const [sessionExpired, setSessionExpired] = useState(false)
  // A finished profile reopened from "Edit profile" lands on the preview, which links to
  // every section, instead of the completion screen it came from.
  const [editing, setEditing] = useState(false)

  const wizard = useWizard({ totalSteps: TOTAL_STEPS })

  // Load existing profile on mount to resume progress
  useEffect(() => {
    async function loadProfile() {
      if (!session?.user) {
        setLoading(false)
        return
      }

      // Explicit column list — migration 059 revokes client SELECT on
      // stripe_customer_id, so a '*' select would 42501 for the whole row.
      const { data, error } = await supabase
        .from('employer_profiles')
        .select(
          'onboarding_step, onboarding_complete, farm_type, farm_name, region, herd_size, shed_type, milking_frequency, breed, property_size_ha, ownership_type, culture_description, team_size, about_farm, accommodation_available, accommodation_type, accommodation_extras, farm_types, nearest_town, distance_from_town_km, calving_system, career_development, hiring_frequency, couples_welcome, partner_role, vehicle_provided, vehicle_types, broadband_available, salary_min, salary_max, inz_accredited, inz_accreditation_expires',
        )
        .eq('user_id', session.user.id)
        .single()

      if (error && error.code !== 'PGRST116') {
        // PGRST116 = no rows found (expected for new users)
        // reportError, not console.error: the console integration concatenates its arguments, so
        // a PostgrestError arrived in Sentry as '[object Object]' (TOPFARMS-WEB-7) and the alert
        // could not name its own cause. code/details/hint are lifted by reportError itself.
        reportError('employer onboarding profile load', error)
        setProfileError(true)
        setLoading(false)
        return
      }

      if (data) {
        setEditing(!!data.onboarding_complete)
        const resumeStep = data.onboarding_complete
          ? PREVIEW_STEP
          : Math.min(data.onboarding_step ?? 0, TOTAL_STEPS - 1)
        wizard.goToStep(resumeStep)
        setProfileData({
          farm_type: data.farm_type,
          farm_name: data.farm_name,
          region: data.region,
          herd_size: data.herd_size,
          shed_type: data.shed_type,
          milking_frequency: data.milking_frequency,
          breed: data.breed,
          property_size_ha: data.property_size_ha,
          ownership_type: data.ownership_type,
          // Step 2 reads these as defaults, so omitting them here would clear a returning
          // employer's accreditation claim and write the blank back — the role_type_pref
          // data-loss shape (2026-08-16).
          inz_accredited: data.inz_accredited,
          inz_accreditation_expires: data.inz_accreditation_expires,
          culture_description: data.culture_description,
          team_size: data.team_size,
          about_farm: data.about_farm,
          accommodation_available: data.accommodation_available,
          accommodation_type: data.accommodation_type,
          // Phase 8 new fields: use accommodation_extras if present, otherwise
          accommodation_extras: data.accommodation_extras ?? [],
          farm_types: data.farm_types,
          nearest_town: data.nearest_town,
          distance_from_town_km: data.distance_from_town_km,
          calving_system: data.calving_system,
          career_development: data.career_development,
          hiring_frequency: data.hiring_frequency,
          couples_welcome: data.couples_welcome,
          partner_role: data.partner_role,
          vehicle_provided: data.vehicle_provided,
          vehicle_types: data.vehicle_types,
          broadband_available: data.broadband_available,
          salary_min: data.salary_min,
          salary_max: data.salary_max,
        })
      }

      setLoading(false)
    }

    loadProfile()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user?.id, reloadNonce, location.key])

  async function handleStepComplete(stepData: Partial<EmployerProfileData>, stepIndex: number) {
    if (inFlight.current) return
    if (!session?.user) {
      setSessionExpired(true)
      return
    }
    inFlight.current = true

    const updatedData = { ...profileData, ...stepData }
    setProfileData(updatedData)

    setSaving(true)

    const isLastStep = stepIndex === TOTAL_STEPS - 1

    const upsertPayload = {
      user_id: session.user.id,
      ...updatedData,
      onboarding_step: stepIndex + 1,
      ...(isLastStep ? { onboarding_complete: true } : {}),
    }

    const { error } = await supabase
      .from('employer_profiles')
      .upsert(upsertPayload, { onConflict: 'user_id' })

    setSaving(false)
    inFlight.current = false

    if (isSessionExpiredError(error)) {
      setSessionExpired(true)
      return
    }
    if (error) {
      toast.error('Failed to save progress. Please try again.')
      reportError('employer onboarding: save', error)
      return
    }

    if (!isLastStep) {
      wizard.nextStep()
    }
    // Step 8 (isLastStep) handles its own navigation via CTAs in Step8Complete
  }

  const currentStep = wizard.currentStep
  const title =
    currentStep === TOTAL_STEPS - 1
      ? 'Your farm profile is ready'
      : editing
        ? 'Edit your farm profile'
        : 'Set up your farm profile'
  usePageMeta(`${title} | TopFarms`)

  if (profileError) {
    return (
      <DashboardLayout>
        <ErrorState
          message="We could not load your farm profile"
          onRetry={() => {
            setProfileError(false)
            setReloadNonce((n) => n + 1)
          }}
        />
      </DashboardLayout>
    )
  }

  if (loading) {
    return (
      <DashboardLayout>
        <WizardSkeleton label="Loading your farm profile" />
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-2xl space-y-8">
        {/* Header. The save indicator sits beside the title, not above the step, so it
            appearing never pushes the form down (W3-employer-onboarding-11). */}
        <div className="flex items-center justify-between gap-4">
          <h1 className="font-display text-brand-900 text-[28px] leading-[31px] font-black tracking-[-0.03em]">
            {title}
          </h1>
          <Pending variant="inline" active={saving} label="Saving…" showLabel />
        </div>

        {/* Step indicator */}
        <StepIndicator currentStep={currentStep} totalSteps={TOTAL_STEPS} labels={STEP_LABELS} />

        {/* Step content */}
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
            <Step1FarmType
              onComplete={(data) => handleStepComplete(data, 0)}
              defaultValues={{ farm_type: profileData.farm_type }}
            />
          )}

          {currentStep === 1 && (
            <Step2FarmDetails
              onComplete={(data) => handleStepComplete(data, 1)}
              onBack={() => wizard.prevStep()}
              defaultValues={{
                farm_name: profileData.farm_name,
                region: profileData.region,
                herd_size: profileData.herd_size ?? undefined,
                shed_type: profileData.shed_type,
                milking_frequency: profileData.milking_frequency ?? undefined,
                breed: profileData.breed ?? undefined,
                property_size_ha: profileData.property_size_ha ?? undefined,
                ownership_type: profileData.ownership_type,
                inz_accredited: profileData.inz_accredited,
                inz_accreditation_expires: profileData.inz_accreditation_expires ?? undefined,
                // Step 1 answers `farm_type` (singular enum); this step requires
                // `farm_types` (array). Without this seed the employer picks their
                // farm type twice and step 1's answer never satisfies step 2.
                farm_types: profileData.farm_types?.length
                  ? profileData.farm_types
                  : profileData.farm_type
                    ? [profileData.farm_type]
                    : [],
              }}
            />
          )}

          {currentStep === 2 && (
            <Step3Culture
              farmTypes={profileData.farm_types}
              onComplete={(data) => handleStepComplete(data, 2)}
              onBack={() => wizard.prevStep()}
              defaultValues={{
                culture_description: profileData.culture_description,
                team_size: profileData.team_size,
                about_farm: profileData.about_farm,
                calving_system: profileData.calving_system ?? undefined,
                nearest_town: profileData.nearest_town,
                distance_from_town_km: profileData.distance_from_town_km,
              }}
            />
          )}

          {currentStep === 3 && (
            <Step4Accommodation
              onComplete={(data) => handleStepComplete(data, 3)}
              onBack={() => wizard.prevStep()}
              defaultValues={{
                accommodation_available: profileData.accommodation_available,
                accommodation_type: profileData.accommodation_type ?? undefined,
                accommodation_extras: profileData.accommodation_extras,
                career_development: profileData.career_development,
                hiring_frequency: profileData.hiring_frequency,
                couples_welcome: profileData.couples_welcome,
                partner_role: profileData.partner_role ?? undefined,
                vehicle_provided: profileData.vehicle_provided,
                vehicle_types: profileData.vehicle_types,
                broadband_available: profileData.broadband_available,
                salary_min: profileData.salary_min,
                salary_max: profileData.salary_max,
              }}
            />
          )}

          {currentStep === 4 && (
            <Step5Verification
              onComplete={(data) => handleStepComplete(data, 4)}
              onBack={() => wizard.prevStep()}
            />
          )}

          {currentStep === 5 && (
            <Step6Pricing
              onComplete={(data) => handleStepComplete(data, 5)}
              onBack={() => wizard.prevStep()}
            />
          )}

          {currentStep === 6 && (
            <Step7Preview
              onComplete={() => handleStepComplete({}, 6)}
              onBack={() => wizard.prevStep()}
              onGoToStep={(step) => wizard.goToStep(step)}
              profileData={profileData}
            />
          )}

          {currentStep === 7 && (
            <Step8Complete
              // ONBOARD-EMP-CTA-01: Step 8 finalizes onboarding (writes
              // onboarding_complete=true via handleStepComplete on mount).
              // Without this, the wizard reaches the "complete!" screen but the
              // DB flag stays false, and PostJob.tsx:127 traps the user with
              // "Complete your farm profile first" → infinite loop.
              onComplete={() => handleStepComplete({}, 7)}
              profileData={{
                farm_name: profileData.farm_name,
                region: profileData.region,
                farm_types: profileData.farm_types,
                accommodation_available: profileData.accommodation_available,
                about_farm: profileData.about_farm,
              }}
            />
          )}
        </div>
      </div>
    </DashboardLayout>
  )
}
