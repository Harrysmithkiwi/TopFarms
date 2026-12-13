import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { StepIndicator } from '@/components/ui/StepIndicator'
import { supabase } from '@/lib/supabase'
import { reportError } from '@/lib/observability'
import { useAuth } from '@/hooks/useAuth'
import { useSeekerContact } from '@/hooks/useSeekerContact'
import { isSessionExpiredError, useWizard } from '@/hooks/useWizard'
import { usePageMeta } from '@/lib/usePageMeta'
import { SeekerStep1FarmType } from './steps/SeekerStep1FarmType'
import { SeekerStep2Experience } from './steps/SeekerStep2Experience'
import { SeekerStep3Qualifications } from './steps/SeekerStep3Qualifications'
import { SeekerStep4Skills } from './steps/SeekerStep4Skills'
import { SeekerStep5LifeSituation } from './steps/SeekerStep5LifeSituation'
import { SeekerStep6Visa } from './steps/SeekerStep6Visa'
import { SeekerStep7Complete } from './steps/SeekerStep7Complete'
import type { SeekerProfileData } from '@/types/domain'
import { ErrorState } from '@/components/ui/ErrorState'
import { Pending } from '@/components/ui/Pending'
import { Shimmer } from '@/components/ui/Skeleton'

const STEP_LABELS = [
  'About you',
  'Experience',
  'Qualifications',
  'Skills',
  'Life situation',
  'Visa',
  'Complete',
]

const TOTAL_STEPS = 7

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

export function SeekerOnboarding() {
  const { session } = useAuth()
  const navigate = useNavigate()
  const { firstName } = useSeekerContact()
  const [profileData, setProfileData] = useState<Partial<SeekerProfileData>>({})
  const [loading, setLoading] = useState(true)
  const [profileError, setProfileError] = useState(false)
  const [reloadNonce, setReloadNonce] = useState(0)
  const [saving, setSaving] = useState(false)
  // A ref, not state: two clicks in one frame both see `saving === false`, and each ran an
  // upsert and a nextStep(), landing the seeker two steps ahead (W3-seeker-onboarding-04).
  const inFlight = useRef(false)
  const [sessionExpired, setSessionExpired] = useState(false)
  const [seekerProfileId, setSeekerProfileId] = useState<string | null>(null)

  // BUG-03 2026-05-04: guard against double-firing the completion marker when
  // currentStep transitions to the final step. SeekerStep7Complete has no
  // onComplete prop of its own; SeekerOnboarding marks completion via this useEffect.
  const completionMarked = useRef(false)

  const wizard = useWizard({ totalSteps: TOTAL_STEPS })

  // Load existing seeker profile on mount to resume progress
  useEffect(() => {
    async function loadProfile() {
      if (!session?.user) {
        setLoading(false)
        return
      }

      const { data, error } = await supabase
        .from('seeker_profiles')
        .select('*')
        .eq('user_id', session.user.id)
        .single()

      if (error && error.code !== 'PGRST116') {
        // PGRST116 = no rows found (expected for new users). Anything else and we
        // do NOT know whether this seeker has onboarded -- and Phase 5.6 says an
        // unknown must not be rendered as a known. Falling through here restarts
        // the wizard at step 0 for someone who already finished it.
        reportError('seeker onboarding: load profile', error)
        setProfileError(true)
        setLoading(false)
        return
      }

      if (data) {
        // BUG-03 2026-05-04: re-entry redirect. If onboarding is already complete,
        // /onboarding/seeker should bounce rather than re-render the wizard chrome.
        //
        // 2026-08-16: it used to bounce to the dashboard, which made every "Edit
        // Profile" affordance a no-op — the seeker clicked and simply stayed put,
        // with no way to change anything ever again. The `/profile` route this
        // comment anticipated now exists as /dashboard/seeker/profile, so send them
        // there: a stale link or bookmark lands on the editor instead of a dead end.
        if (data.onboarding_complete) {
          navigate('/dashboard/seeker/profile', { replace: true })
          return
        }
        const resumeStep = Math.min(data.onboarding_step ?? 0, TOTAL_STEPS - 1)
        wizard.goToStep(resumeStep)
        setSeekerProfileId(data.id)
        setProfileData({
          sector_pref: data.sector_pref,
          // role_type_pref was missing from this list until 2026-08-16 while step 1
          // read it as a default value, so a seeker who left mid-onboarding and came
          // back found their chosen roles cleared — and the upsert below then wrote
          // that empty state over the real one.
          role_type_pref: data.role_type_pref,
          // Same trap as role_type_pref above: step 1 reads this as a default, so omitting
          // it here would clear a returning seeker's stated terms and then write the blank
          // back over the real value.
          contract_type_pref: data.contract_type_pref,
          years_experience: data.years_experience,
          shed_types_experienced: data.shed_types_experienced,
          herd_sizes_worked: data.herd_sizes_worked,
          dairynz_level: data.dairynz_level,
          region: data.region,
          open_to_relocate: data.open_to_relocate,
          accommodation_needed: data.accommodation_needed,
          housing_type_pref: data.housing_type_pref,
          pets: data.pets,
          couples_seeking: data.couples_seeking,
          family: data.family,
          visa_status: data.visa_status,
          min_salary: data.min_salary,
          availability_date: data.availability_date,
          licence_types: data.licence_types,
          certifications: data.certifications,
          housing_sub_options: data.housing_sub_options,
          preferred_regions: data.preferred_regions,
          notice_period_text: data.notice_period_text,
          // Raw, not coerced: undefined is dropped from the upsert body, so the wizard never
          // writes a consent value the seeker did not set on step 6. Step 6 reads it as `=== true`.
          job_alert_consent: data.job_alert_consent,
        })
      }

      setLoading(false)
    }

    loadProfile()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user?.id, reloadNonce])

  // BUG-03 2026-05-04: SeekerStep7Complete has no onComplete prop and no explicit
  // "finish" button — it's a "you're done" matches view. Without firing the completion
  // upsert, onboarding_complete stays false forever, and re-entry to /onboarding/seeker
  // resumes at step 6 (the matches view inside wizard chrome) instead of redirecting
  // to dashboard. Mark complete on the first transition to the final step. The upsert
  // is idempotent (onConflict user_id), so StrictMode double-fire is harmless.
  useEffect(() => {
    if (
      wizard.currentStep === TOTAL_STEPS - 1 &&
      session?.user &&
      seekerProfileId &&
      !completionMarked.current
    ) {
      completionMarked.current = true
      handleStepComplete({}, TOTAL_STEPS - 1)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wizard.currentStep, session?.user?.id, seekerProfileId])

  async function handleStepComplete(stepData: Partial<SeekerProfileData>, stepIndex: number) {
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

    const { data: upsertData, error } = await supabase
      .from('seeker_profiles')
      .upsert(upsertPayload, { onConflict: 'user_id' })
      .select('id')
      .single()

    setSaving(false)
    inFlight.current = false

    if (isSessionExpiredError(error)) {
      setSessionExpired(true)
      return
    }
    if (error) {
      toast.error('Failed to save progress. Please try again.')
      reportError('seeker onboarding: upsert', error)
      return
    }

    // Track the seeker profile ID after first upsert (needed for skills step)
    if (upsertData?.id && !seekerProfileId) {
      setSeekerProfileId(upsertData.id)
    }

    if (!isLastStep) {
      wizard.nextStep()
    }
  }

  const currentStep = wizard.currentStep
  const title =
    currentStep === TOTAL_STEPS - 1 ? 'Your profile is ready' : 'Set up your job seeker profile'
  usePageMeta(`${title} | TopFarms`)

  if (profileError) {
    return (
      <DashboardLayout>
        <ErrorState
          message="We could not load your profile"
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
        <WizardSkeleton label="Loading your profile" />
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-2xl space-y-8">
        {/* Header. The save indicator sits beside the title, not above the step, so it
            appearing never pushes the form down (W3-seeker-onboarding-02). */}
        <div className="flex items-center justify-between gap-4">
          <h1 className="font-display text-brand-900 text-display-m font-black">
            {title}
          </h1>
          <Pending variant="inline" active={saving} label="Saving…" showLabel />
        </div>

        {/* Step indicator */}
        <StepIndicator currentStep={currentStep} totalSteps={TOTAL_STEPS} labels={STEP_LABELS} />

        {/*
          Escape hatch, deliberately only from step 2 onward. Step 1 is the matchable core
          (sector, region, role) — leaving before it produces a profile the match engine
          cannot see, which is worse for the seeker than a slightly longer form. After it,
          every remaining step only sharpens an existing score, so holding someone hostage
          to another five screens just loses them. Their progress is already saved: each
          step upserts on completion.
        */}
        {currentStep > 0 && currentStep < TOTAL_STEPS - 1 && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => navigate('/dashboard/seeker')}
              className="text-text-muted hover:text-text focus-visible:outline-brand text-label min-h-[44px] cursor-pointer underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              Save and finish later
            </button>
          </div>
        )}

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
            <SeekerStep1FarmType
              onComplete={(data) => handleStepComplete(data, 0)}
              defaultValues={{
                sector_pref: profileData.sector_pref,
                region: profileData.region,
                role_type_pref: profileData.role_type_pref,
                contract_type_pref: profileData.contract_type_pref,
              }}
            />
          )}

          {currentStep === 1 && (
            <SeekerStep2Experience
              sectorPref={profileData.sector_pref}
              onComplete={(data) => handleStepComplete(data, 1)}
              onBack={() => wizard.prevStep()}
              defaultValues={{
                years_experience: profileData.years_experience,
                shed_types_experienced: profileData.shed_types_experienced,
                herd_sizes_worked: profileData.herd_sizes_worked,
              }}
            />
          )}

          {currentStep === 2 && (
            <SeekerStep3Qualifications
              sectorPref={profileData.sector_pref}
              onComplete={(data) => handleStepComplete(data, 2)}
              onBack={() => wizard.prevStep()}
              defaultValues={{
                dairynz_level: profileData.dairynz_level,
                licence_types: profileData.licence_types,
                certifications: profileData.certifications,
              }}
            />
          )}

          {currentStep === 3 && (
            <SeekerStep4Skills
              onComplete={(data) => handleStepComplete(data, 3)}
              onBack={() => wizard.prevStep()}
              seekerId={seekerProfileId}
              sectorPref={profileData.sector_pref}
            />
          )}

          {currentStep === 4 && (
            <SeekerStep5LifeSituation
              onComplete={(data) => handleStepComplete(data, 4)}
              onBack={() => wizard.prevStep()}
              defaultValues={{
                couples_seeking: profileData.couples_seeking,
                accommodation_needed: profileData.accommodation_needed,
                housing_sub_options: profileData.housing_sub_options,
                preferred_regions: profileData.preferred_regions,
                min_salary: profileData.min_salary,
                availability_date: profileData.availability_date,
                notice_period_text: profileData.notice_period_text,
              }}
            />
          )}

          {currentStep === 5 && (
            <SeekerStep6Visa
              onComplete={(data) => handleStepComplete(data, 5)}
              onBack={() => wizard.prevStep()}
              showAlertConsent
              defaultValues={{
                visa_status: profileData.visa_status,
                job_alert_consent: profileData.job_alert_consent,
              }}
            />
          )}

          {currentStep === 6 && (
            <SeekerStep7Complete
              profileData={{
                sector_pref: profileData.sector_pref,
                years_experience: profileData.years_experience,
                dairynz_level: profileData.dairynz_level,
                accommodation_needed: profileData.accommodation_needed,
                // Audit F-23, the display half: this read `preferred_regions?.[0] ?? region`,
                // so the completion summary could show a different region than the one
                // actually stored and scored on. Show what is in the profile.
                region: profileData.region,
                visa_status: profileData.visa_status,
                licence_types: profileData.licence_types,
                certifications: profileData.certifications,
              }}
              firstName={firstName.trim() || undefined}
              seekerProfileId={seekerProfileId ?? undefined}
            />
          )}
        </div>
      </div>
    </DashboardLayout>
  )
}
