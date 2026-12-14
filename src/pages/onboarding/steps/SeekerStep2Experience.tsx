import { useForm, Controller } from 'react-hook-form'
import { z } from 'zod'
import { optionalNumber } from '@/lib/zodHelpers'
import { zodResolver } from '@hookform/resolvers/zod'
import { Input } from '@/components/ui/Input'
import { Checkbox } from '@/components/ui/Checkbox'
import { Button } from '@/components/ui/Button'
import { SHED_TYPES, HERD_SIZE_BUCKETS } from '@/types/domain'
import type { SeekerProfileData, ShedType, HerdSizeBucket } from '@/types/domain'

const schema = z.object({
  years_experience: optionalNumber(
    z.coerce
      .number({ error: 'Enter your years of experience as a number' })
      .min(0, 'Enter 0 or more')
      .max(50, 'Enter 50 or fewer'),
  ),
  shed_types_experienced: z.array(z.string()).optional(),
  herd_sizes_worked: z.array(z.string()).optional(),
})

type FormData = z.infer<typeof schema>

interface SeekerStep2Props {
  onComplete: (data: Partial<SeekerProfileData>) => void
  onBack?: () => void
  defaultValues?: {
    years_experience?: number
    shed_types_experienced?: ShedType[]
    herd_sizes_worked?: HerdSizeBucket[]
  }
  /** The seeker's sectors from step 1. Shed types and herd sizes are dairy questions, so
   *  they show only when this includes 'dairy'. Undefined (a caller that does not pass it)
   *  keeps them visible rather than hiding them from a dairy seeker. */
  sectorPref?: string[]
  /** Overrides the submit label. The profile editor reuses this form to edit one
   *  section, where "Continue" would imply a next step that does not exist. */
  submitLabel?: string
}

export function SeekerStep2Experience({
  onComplete,
  onBack,
  defaultValues,
  sectorPref,
  submitLabel = 'Continue',
}: SeekerStep2Props) {
  const isDairy = !sectorPref || sectorPref.includes('dairy')

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      years_experience: defaultValues?.years_experience,
      shed_types_experienced: defaultValues?.shed_types_experienced ?? [],
      herd_sizes_worked: defaultValues?.herd_sizes_worked ?? [],
    },
  })

  function onSubmit(data: FormData) {
    // Hidden dairy questions are cleared, not left out: the shell upserts the merged profile, so
    // an omitted key would keep a stale answer from when the seeker last chose dairy.
    onComplete({
      years_experience: data.years_experience,
      shed_types_experienced: (isDairy ? (data.shed_types_experienced ?? []) : []) as ShedType[],
      herd_sizes_worked: (isDairy ? (data.herd_sizes_worked ?? []) : []) as HerdSizeBucket[],
    })
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div>
        <h2 className="text-text text-lg font-bold">Your experience</h2>
      </div>

      {/* Years of experience */}
      <div>
        <Input
          type="number"
          label="Years of farm experience"
          min={0}
          max={50}
          error={errors.years_experience?.message}
          {...register('years_experience')}
        />
      </div>

      {isDairy && (
        <>
          {/* Shed types */}
          <fieldset>
            <legend className="font-body text-text text-label mb-3 font-medium">
              Shed types you've worked with
            </legend>
            <div className="space-y-2.5">
              <Controller
                control={control}
                name="shed_types_experienced"
                render={({ field }) => (
                  <>
                    {SHED_TYPES.map((shed) => {
                      const isChecked = (field.value ?? []).includes(shed.value)
                      return (
                        <Checkbox
                          key={shed.value}
                          label={shed.label}
                          checked={isChecked}
                          onCheckedChange={(checked) => {
                            const current = field.value ?? []
                            if (checked) {
                              field.onChange([...current, shed.value])
                            } else {
                              field.onChange(current.filter((v) => v !== shed.value))
                            }
                          }}
                        />
                      )
                    })}
                  </>
                )}
              />
            </div>
          </fieldset>

          {/* Herd sizes */}
          <fieldset>
            <legend className="font-body text-text text-label mb-3 font-medium">
              Herd sizes you've worked with
            </legend>
            <div className="space-y-2.5">
              <Controller
                control={control}
                name="herd_sizes_worked"
                render={({ field }) => (
                  <>
                    {HERD_SIZE_BUCKETS.map((bucket) => {
                      const isChecked = (field.value ?? []).includes(bucket.value)
                      return (
                        <Checkbox
                          key={bucket.value}
                          label={bucket.label}
                          checked={isChecked}
                          onCheckedChange={(checked) => {
                            const current = field.value ?? []
                            if (checked) {
                              field.onChange([...current, bucket.value])
                            } else {
                              field.onChange(current.filter((v) => v !== bucket.value))
                            }
                          }}
                        />
                      )
                    })}
                  </>
                )}
              />
            </div>
          </fieldset>
        </>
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
