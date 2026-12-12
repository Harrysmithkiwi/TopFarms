import { useEffect, useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Select } from '@/components/ui/Select'
import { Button } from '@/components/ui/Button'
import { ChipSelector } from '@/components/ui/ChipSelector'
import { DocumentUploader } from '@/components/ui/DocumentUploader'
import { Pending } from '@/components/ui/Pending'
import { ErrorState } from '@/components/ui/ErrorState'
import { useAuth } from '@/hooks/useAuth'
import { supabase } from '@/lib/supabase'
import { DAIRYNZ_LEVELS, LICENCE_TYPE_OPTIONS, CERTIFICATION_OPTIONS } from '@/types/domain'
import type { SeekerProfileData, DairyNZLevel } from '@/types/domain'

const schema = z.object({
  dairynz_level: z.string().optional(),
  licence_types: z.array(z.string()).optional(),
  certifications: z.array(z.string()).optional(),
})

type FormData = z.infer<typeof schema>

interface SeekerStep3Props {
  onComplete: (data: Partial<SeekerProfileData>) => void
  onBack?: () => void
  defaultValues?: {
    dairynz_level?: DairyNZLevel
    licence_types?: string[]
    certifications?: string[]
  }
  /** The seeker's sectors from step 1. The DairyNZ level is a dairy question, so it shows
   *  only when this includes 'dairy'. Undefined keeps it visible. */
  sectorPref?: string[]
  /** Overrides the submit label. The profile editor reuses this form to edit one
   *  section, where "Continue" would imply a next step that does not exist. */
  submitLabel?: string
}

const LEVEL_OPTIONS = DAIRYNZ_LEVELS.map((l) => ({ value: l.value, label: l.label }))

// Seeker side: a selected chip takes the straw fill (DECISIONS D3), ink text and ring.
// ponytail: same override as SeekerStep1; belongs on ChipSelector as a prop.
const STRAW_CHIPS =
  '[&>button[aria-pressed=true]]:bg-straw [&>button[aria-pressed=true]]:border-brand-900 [&>button[aria-pressed=true]]:text-text [&>button[aria-pressed=true]:focus-visible]:outline-text'

type ProfileLookup = { status: 'loading' | 'error' | 'ready'; id: string | null }

export function SeekerStep3Qualifications({
  onComplete,
  onBack,
  defaultValues,
  sectorPref,
  submitLabel = 'Continue',
}: SeekerStep3Props) {
  const { session } = useAuth()
  const userId = session?.user?.id
  const isDairy = !sectorPref || sectorPref.includes('dairy')

  // The uploader needs seeker_profiles.id. useSeekerProfileId returns null for loading,
  // failure and no-row alike, so this step looks it up itself to show each one
  // (W3-seeker-step3-02): a pending state, an error with retry, or a note.
  const [lookup, setLookup] = useState<ProfileLookup>({ status: 'loading', id: null })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (!userId) return
    let cancelled = false
    supabase
      .from('seeker_profiles')
      .select('id')
      .eq('user_id', userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return
        setLookup(error ? { status: 'error', id: null } : { status: 'ready', id: data?.id ?? null })
      })
    return () => {
      cancelled = true
    }
  }, [userId, attempt])

  function retryLookup() {
    setLookup({ status: 'loading', id: null })
    setAttempt((n) => n + 1)
  }

  const { handleSubmit, control, watch } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      dairynz_level: defaultValues?.dairynz_level ?? '',
      licence_types: defaultValues?.licence_types ?? [],
      certifications: defaultValues?.certifications ?? [],
    },
  })

  const selectedLevel = watch('dairynz_level')
  const selectedLevelInfo = DAIRYNZ_LEVELS.find((l) => l.value === selectedLevel)

  function onSubmit(data: FormData) {
    // A hidden DairyNZ level is cleared (null), not left out, so no stale level survives a
    // change of sector; undefined would drop out of the upsert and keep the old value.
    onComplete({
      dairynz_level: (isDairy ? data.dairynz_level || null : null) as DairyNZLevel | undefined,
      licence_types: data.licence_types,
      certifications: data.certifications,
    })
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div>
        <h2 className="text-text text-lg font-bold">Qualifications</h2>
        <p className="text-text-muted mt-1 text-sm">
          Licences, certificates and documents. Add what you hold.
        </p>
      </div>

      {isDairy && (
        <>
          <div className="space-y-3">
            <Controller
              control={control}
              name="dairynz_level"
              render={({ field }) => (
                <Select
                  label="DairyNZ level, if any"
                  placeholder="Select a level"
                  options={LEVEL_OPTIONS}
                  value={field.value}
                  onValueChange={field.onChange}
                />
              )}
            />

            {/* Description of selected level */}
            {selectedLevelInfo && (
              <div className="border-brand-hover bg-brand-50/40 text-text rounded-8 text-label flex items-start gap-2 border-[1.5px] p-3">
                <svg
                  className="text-brand-hover mt-0.5 h-4 w-4 flex-shrink-0"
                  viewBox="0 0 16 16"
                  fill="none"
                  aria-hidden="true"
                >
                  <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
                  <path
                    d="M8 7v4M8 5.5v.5"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
                <span className="text-text-muted">{selectedLevelInfo.description}</span>
              </div>
            )}
          </div>

          {/* DairyNZ levels overview */}
          <div className="border-border rounded-8 space-y-2 border-[1.5px] p-4">
            <p className="font-body text-text text-label font-medium">DairyNZ levels overview</p>
            <div className="space-y-1.5">
              {DAIRYNZ_LEVELS.map((level) => (
                <div key={level.value} className="flex gap-2">
                  <span className="font-body text-brand-hover min-w-[60px] text-xs font-medium">
                    {level.label}
                  </span>
                  <span className="font-body text-text-muted text-xs">{level.description}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* NZ driver's licence */}
      <div>
        <Controller
          control={control}
          name="licence_types"
          render={({ field }) => (
            <ChipSelector
              label="NZ driver's licence"
              options={LICENCE_TYPE_OPTIONS}
              value={field.value ?? []}
              onChange={field.onChange}
              mode="multi"
              columns="inline"
              className={STRAW_CHIPS}
            />
          )}
        />
      </div>

      {/* Certifications */}
      <div>
        <Controller
          control={control}
          name="certifications"
          render={({ field }) => (
            <ChipSelector
              label="Certifications"
              options={CERTIFICATION_OPTIONS}
              value={field.value ?? []}
              onChange={field.onChange}
              mode="multi"
              columns="inline"
              className={STRAW_CHIPS}
            />
          )}
        />
      </div>

      {/* Documents */}
      <div>
        <h3 className="font-body text-text text-label mb-1 font-medium">Documents</h3>
        <p className="font-body text-text-muted mb-3 text-xs">
          Upload your CV, certificates, and references (PDF, DOC, DOCX, JPG, PNG — max 10MB each, up
          to 5 files)
        </p>
        {userId && lookup.status === 'loading' && (
          <Pending variant="inline" label="Loading your documents" showLabel />
        )}
        {userId && lookup.status === 'error' && (
          <ErrorState compact message="We could not load your documents." onRetry={retryLookup} />
        )}
        {userId && lookup.status === 'ready' && !lookup.id && (
          <p className="font-body text-text-muted text-sm">
            You can add documents once your profile is saved.
          </p>
        )}
        {userId && lookup.status === 'ready' && lookup.id && (
          <DocumentUploader
            seekerProfileId={lookup.id}
            bucket="seeker-documents"
            path={`${userId}/documents`}
            accept={{
              'application/pdf': ['.pdf'],
              'application/msword': ['.doc'],
              'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
              'image/jpeg': ['.jpg', '.jpeg'],
              'image/png': ['.png'],
            }}
            maxSize={10 * 1024 * 1024}
            maxFiles={5}
          />
        )}
      </div>

      <div className="flex justify-between pt-2">
        {onBack && (
          <Button type="button" variant="ghost" size="md" onClick={onBack}>
            Back
          </Button>
        )}
        <Button type="submit" variant="primary" size="md" className={onBack ? '' : 'ml-auto'}>
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}
