import { useId, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import { optionalNumber } from '@/lib/zodHelpers'
import { zodResolver } from '@hookform/resolvers/zod'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Toggle } from '@/components/ui/Toggle'
import { Checkbox } from '@/components/ui/Checkbox'
import { Button } from '@/components/ui/Button'
import { InfoBox } from '@/components/ui/InfoBox'
import { PAY_FREQUENCY_OPTIONS, WEEKEND_ROSTER_OPTIONS } from '@/types/domain'

const BENEFIT_OPTIONS = [
  { value: 'Accommodation provided', label: 'Accommodation provided' },
  { value: 'Vehicle provided', label: 'Vehicle provided' },
  { value: 'Phone provided', label: 'Phone provided' },
  { value: 'Meals provided', label: 'Meals provided' },
  { value: 'Training/upskilling', label: 'Training/upskilling' },
  { value: 'Health insurance', label: 'Health insurance' },
  { value: 'Bonus structure', label: 'Bonus structure' },
]

const yearly = z.coerce
  .number()
  .min(1000, 'Enter a yearly salary in dollars, e.g. 65000')
  .max(500000, 'Check this figure: it is over $500,000 a year')

const schema = z
  .object({
    // W5-post-job-steps-04: the field is a yearly figure in dollars. An hourly rate (28) used to
    // pass and preview as "$0k", and a typo (6,500,000) was accepted. jobs has no pay-unit
    // column, so an hourly option cannot be saved; these bounds catch the two mistakes instead.
    salary_min: optionalNumber(yearly),
    salary_max: optionalNumber(yearly),
    benefits: z.array(z.string()),
    other_benefit: z.string().optional(),
    // Phase 8 new fields
    pay_frequency: z.string().optional(),
    on_call_allowance: z.boolean().optional(),
    hours_min: optionalNumber(),
    hours_max: optionalNumber(),
    weekend_roster: z.string().optional(),
  })
  // A fixed salary (65000 / 65000) is a real answer (W5-post-job-steps-03).
  .refine((d) => !d.salary_min || !d.salary_max || d.salary_min <= d.salary_max, {
    message: 'Maximum cannot be less than minimum',
    path: ['salary_max'],
  })

type FormData = z.infer<typeof schema>

interface Step4Props {
  onComplete: (data: Omit<FormData, 'other_benefit'> & { benefits: string[] }) => void
  onBack?: () => void
  defaultValues?: Partial<Omit<FormData, 'other_benefit'>>
  /** The parent's save is in flight. */
  pending?: boolean
}

export function JobStep4Compensation({ onComplete, onBack, defaultValues, pending }: Step4Props) {
  const [includeOther, setIncludeOther] = useState(false)
  const blockedId = useId()

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    control,
    trigger,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      salary_min: defaultValues?.salary_min,
      salary_max: defaultValues?.salary_max,
      benefits: defaultValues?.benefits ?? [],
      other_benefit: '',
      pay_frequency: defaultValues?.pay_frequency ?? '',
      on_call_allowance: defaultValues?.on_call_allowance ?? false,
      hours_min: defaultValues?.hours_min,
      hours_max: defaultValues?.hours_max,
      weekend_roster: defaultValues?.weekend_roster ?? '',
    },
  })

  const currentBenefits = watch('benefits') ?? []
  const otherBenefit = watch('other_benefit') ?? ''

  function toggleBenefit(value: string) {
    if (currentBenefits.includes(value)) {
      setValue(
        'benefits',
        currentBenefits.filter((b) => b !== value),
      )
    } else {
      setValue('benefits', [...currentBenefits, value])
    }
  }

  // "Other" ticked with nothing typed used to save silently without it. Say why Continue waits.
  const blockedReason =
    includeOther && otherBenefit.trim() === '' ? 'Describe the other benefit, or untick Other.' : ''

  function onSubmit(data: FormData) {
    const benefits = [...data.benefits]
    if (includeOther && data.other_benefit?.trim()) {
      benefits.push(data.other_benefit.trim())
    }
    onComplete({
      salary_min: data.salary_min,
      salary_max: data.salary_max,
      benefits,
      pay_frequency: data.pay_frequency,
      on_call_allowance: data.on_call_allowance,
      hours_min: data.hours_min,
      hours_max: data.hours_max,
      weekend_roster: data.weekend_roster,
    })
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div>
        <h2 className="text-text text-lg font-bold">Compensation</h2>
        <p className="text-text-muted mt-1 text-sm">
          Enter the salary range and any additional benefits
        </p>
      </div>

      <div className="space-y-5">
        {/* Salary range */}
        <fieldset aria-describedby="salary-help">
          <legend className="font-body text-text mb-2 text-sm font-medium">
            Salary range (NZD per year)
          </legend>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Minimum"
              type="number"
              inputMode="numeric"
              placeholder="e.g. 60000"
              error={errors.salary_min?.message}
              {...register('salary_min')}
            />
            <Input
              label="Maximum"
              type="number"
              inputMode="numeric"
              placeholder="e.g. 80000"
              error={errors.salary_max?.message}
              {...register('salary_max', { onBlur: () => trigger('salary_max') })}
            />
          </div>
          <p id="salary-help" className="text-text-muted mt-1 text-sm">
            Leave blank if negotiable or you prefer not to say. For a fixed salary, enter the same
            figure twice.
          </p>
        </fieldset>

        {/* Market rate hint */}
        <div className="mt-2">
          <InfoBox variant="blue">
            Not sure what to offer? The Federated Farmers / Rabobank remuneration survey is the
            standard NZ reference for farm salaries.
          </InfoBox>
        </div>

        {/* Pay frequency */}
        <Controller
          control={control}
          name="pay_frequency"
          render={({ field }) => (
            <Select
              label="Pay frequency"
              placeholder="Select pay frequency"
              options={PAY_FREQUENCY_OPTIONS}
              value={field.value}
              onValueChange={field.onChange}
            />
          )}
        />

        {/* On-call allowance toggle */}
        <div className="border-border bg-surface rounded-12 border p-4">
          <Controller
            control={control}
            name="on_call_allowance"
            render={({ field }) => (
              <Toggle
                id="on_call_allowance"
                label="On-call allowance"
                description="Extra pay for on-call duties."
                checked={field.value}
                onCheckedChange={field.onChange}
              />
            )}
          />
        </div>

        {/* Working hours per week */}
        <fieldset>
          <legend className="font-body text-text mb-2 text-sm font-medium">
            Working hours per week
          </legend>
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Min hours"
              type="number"
              placeholder="e.g. 40"
              {...register('hours_min')}
            />
            <Input
              label="Max hours"
              type="number"
              placeholder="e.g. 55"
              {...register('hours_max')}
            />
          </div>
        </fieldset>

        {/* Weekend roster */}
        <Controller
          control={control}
          name="weekend_roster"
          render={({ field }) => (
            <Select
              label="Weekend roster"
              placeholder="Select weekend roster"
              options={WEEKEND_ROSTER_OPTIONS}
              value={field.value}
              onValueChange={field.onChange}
            />
          )}
        />

        {/* Benefits */}
        <fieldset>
          <legend className="font-body text-text mb-3 text-sm font-medium">Benefits</legend>
          <div className="space-y-2.5">
            {BENEFIT_OPTIONS.map((option) => (
              <Checkbox
                key={option.value}
                label={option.label}
                checked={currentBenefits.includes(option.value)}
                onCheckedChange={() => toggleBenefit(option.value)}
              />
            ))}

            {/* Other benefit */}
            <Checkbox
              label="Other"
              checked={includeOther}
              onCheckedChange={(checked) => {
                setIncludeOther(Boolean(checked))
                if (!checked) {
                  setValue('other_benefit', '')
                }
              }}
            />
            {includeOther && (
              <div className="pl-6">
                <Input
                  label="Other benefit"
                  placeholder="e.g. Firewood supplied"
                  {...register('other_benefit')}
                />
              </div>
            )}
          </div>
        </fieldset>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        {onBack && (
          <Button type="button" variant="ghost" size="md" onClick={onBack}>
            Back
          </Button>
        )}
        <div className="ml-auto flex flex-wrap items-center justify-end gap-3">
          {blockedReason && (
            <p id={blockedId} className="font-body text-text-muted text-sm">
              {blockedReason}
            </p>
          )}
          <Button
            type="submit"
            variant="primary"
            size="md"
            disabled={!!blockedReason}
            pending={pending}
            aria-describedby={blockedReason ? blockedId : undefined}
          >
            Save &amp; continue
          </Button>
        </div>
      </div>
    </form>
  )
}
