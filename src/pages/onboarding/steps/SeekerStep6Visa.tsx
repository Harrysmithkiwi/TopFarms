import { useForm, Controller } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Select } from '@/components/ui/Select'
import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Checkbox'
import { VISA_OPTIONS } from '@/types/domain'
import type { SeekerProfileData, VisaStatus } from '@/types/domain'

const schema = z.object({
  visa_status: z.string().optional(),
  job_alert_consent: z.boolean(),
})

type FormData = z.infer<typeof schema>

interface SeekerStep6Props {
  onComplete: (data: Partial<SeekerProfileData>) => void
  onBack?: () => void
  defaultValues?: { visa_status?: VisaStatus; job_alert_consent?: boolean }
  /** L-13: the onboarding wizard asks for job-alert consent here, its last form step. The
   *  profile editor reuses this form for visa alone, so it leaves the box out. */
  showAlertConsent?: boolean
  /** Overrides the submit label. The profile editor reuses this form to edit one
   *  section, where "Continue" would imply a next step that does not exist. */
  submitLabel?: string
}

const VISA_SELECT_OPTIONS = VISA_OPTIONS.map((v) => ({ value: v.value, label: v.label }))

export function SeekerStep6Visa({
  onComplete, onBack, defaultValues, showAlertConsent = false,
  submitLabel = 'Complete profile',
}: SeekerStep6Props) {
  const { handleSubmit, control } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      visa_status: defaultValues?.visa_status ?? '',
      // Unticked unless the seeker already said yes (Q29): never pre-ticked.
      job_alert_consent: defaultValues?.job_alert_consent === true,
    },
  })

  function onSubmit(data: FormData) {
    onComplete({
      visa_status: (data.visa_status || undefined) as VisaStatus | undefined,
      ...(showAlertConsent ? { job_alert_consent: data.job_alert_consent } : {}),
    })
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-text">
          Visa status
        </h2>
        <p className="mt-1 text-sm text-text-muted">
          Used to match you with employers who can sponsor.
        </p>
      </div>

      <Controller
        control={control}
        name="visa_status"
        render={({ field }) => (
          <Select
            label="Your visa status"
            placeholder="Select your visa status"
            options={VISA_SELECT_OPTIONS}
            value={field.value}
            onValueChange={field.onChange}
          />
        )}
      />

      {/* Info box */}
      <div className="border-info/30 bg-info-bg flex items-start gap-3 rounded-8 border-[1.5px] p-4">
        <svg aria-hidden="true" className="text-info mt-0.5 h-4 w-4 flex-shrink-0" viewBox="0 0 16 16" fill="none">
          <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
          <path d="M8 7v4M8 5.5v.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        {/* text-on-bg, not the raw --color-info: this box sits on a tint, and the
            Phase 4.1 contract forbids the fill colour carrying text. */}
        <p className="font-body text-info-text-on-bg text-label">
          Your visa status helps us match you with jobs that offer the right sponsorship. This
          information is only shared with employers when you apply.
        </p>
      </div>

      {showAlertConsent && (
        <div className="space-y-1">
          <Controller
            control={control}
            name="job_alert_consent"
            render={({ field }) => (
              <Checkbox
                id="job-alert-consent"
                label="Email me when a new job matches me"
                checked={field.value}
                onCheckedChange={field.onChange}
              />
            )}
          />
          <p className="text-text-muted font-body pl-[34px] text-[13px]">
            You can turn this off any time from your profile.
          </p>
        </div>
      )}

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
