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
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { PAY_FREQUENCY_OPTIONS, WEEKEND_ROSTER_OPTIONS } from '@/types/domain'
import type { PayUnit } from '@/lib/formatPay'

const BENEFIT_OPTIONS = [
  { value: 'Accommodation provided', label: 'Accommodation provided' },
  { value: 'Vehicle provided', label: 'Vehicle provided' },
  { value: 'Phone provided', label: 'Phone provided' },
  { value: 'Meals provided', label: 'Meals provided' },
  { value: 'Training/upskilling', label: 'Training/upskilling' },
  { value: 'Health insurance', label: 'Health insurance' },
  { value: 'Bonus structure', label: 'Bonus structure' },
]

// W5-post-job-steps-04 then L-09: a yearly salary and an hourly rate are checked against
// their own bounds, so an hourly 28 cannot be saved as a $28 salary and a salary cannot be
// saved as an hourly rate. jobs.salary_* are integer columns, so an hourly rate is whole
// dollars ($23.50 cannot be stored yet).
const PAY_BOUNDS = {
  year: {
    check: (n: number) => n >= 1000 && n <= 500000,
    message: (n: number) =>
      n < 1000
        ? 'Enter a yearly salary in dollars, e.g. 65000'
        : 'Check this figure: it is over $500,000 a year',
  },
  hour: {
    check: (n: number) => Number.isInteger(n) && n >= 15 && n <= 250,
    message: (n: number) =>
      !Number.isInteger(n)
        ? 'Enter whole dollars, e.g. 28'
        : n < 15
          ? 'Enter an hourly rate in dollars, e.g. 28'
          : 'Check this figure: it is over $250 an hour. For a yearly salary, choose Per year',
  },
} as const

const PAY_UNIT_OPTIONS: { value: PayUnit; label: string }[] = [
  { value: 'year', label: 'Per year' },
  { value: 'hour', label: 'Per hour' },
]

// Q1 (migration 122, jobs_salary_min_unless_casual): a permanent or fixed-term job states at
// least a minimum salary, because the placement fee is set from it. Casual may leave pay blank.
const makeSchema = (payRequired: boolean) => z
  .object({
    salary_min: optionalNumber(),
    salary_max: optionalNumber(),
    pay_unit: z.enum(['year', 'hour']),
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
  .superRefine((d, ctx) => {
    if (payRequired && d.salary_min === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Enter the minimum salary. A single figure is fine.',
        path: ['salary_min'],
      })
    }
    const bounds = PAY_BOUNDS[d.pay_unit]
    for (const key of ['salary_min', 'salary_max'] as const) {
      const n = d[key]
      if (n !== undefined && !bounds.check(n)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: bounds.message(n), path: [key] })
      }
    }
  })

type FormData = z.infer<ReturnType<typeof makeSchema>>

interface Step4Props {
  onComplete: (data: Omit<FormData, 'other_benefit'> & { benefits: string[] }) => void
  onBack?: () => void
  defaultValues?: Partial<Omit<FormData, 'other_benefit'>>
  /** Hourly pay is offered only on casual jobs (Q53; the DB enforces it too). */
  contractType?: string
  /** The parent's save is in flight. */
  pending?: boolean
}

export function JobStep4Compensation({
  onComplete,
  onBack,
  defaultValues,
  contractType,
  pending,
}: Step4Props) {
  const hourlyAllowed = contractType === 'casual'
  // Only casual may leave pay blank; an unknown type is held to the stricter rule, as the DB does.
  const payRequired = contractType !== 'casual'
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
    resolver: zodResolver(makeSchema(payRequired)),
    defaultValues: {
      salary_min: defaultValues?.salary_min,
      salary_max: defaultValues?.salary_max,
      pay_unit: hourlyAllowed ? (defaultValues?.pay_unit ?? 'year') : 'year',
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
  const payUnit = watch('pay_unit')
  const hourly = payUnit === 'hour'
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
      pay_unit: data.pay_unit,
      benefits,
      pay_frequency: data.pay_frequency,
      on_call_allowance: data.on_call_allowance,
      hours_min: data.hours_min,
      hours_max: data.hours_max,
      weekend_roster: data.weekend_roster,
    })
  }

  return (
    // noValidate: the zod message is the one linked to the field by aria-describedby.
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      <div>
        <h2 className="text-text text-lg font-bold">Compensation</h2>
        <p className="text-text-muted mt-1 text-sm">
          Enter the pay range and any additional benefits
        </p>
      </div>

      <div className="space-y-5">
        {/* Pay range. Casual roles can be paid by the hour; every other role is a salary. */}
        <fieldset aria-describedby="salary-help">
          <legend className="font-body text-text mb-2 text-sm font-medium">
            {hourly ? 'Hourly rate (NZD per hour)' : 'Salary range (NZD per year)'}
          </legend>
          {hourlyAllowed && (
            <div className="mb-3">
              <Controller
                control={control}
                name="pay_unit"
                render={({ field }) => (
                  <SegmentedControl
                    aria-label="Pay is"
                    options={PAY_UNIT_OPTIONS}
                    value={field.value}
                    onChange={(v) => {
                      field.onChange(v)
                      // A figure typed for one unit is wrong for the other; check it now.
                      void trigger(['salary_min', 'salary_max'])
                    }}
                  />
                )}
              />
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Minimum"
              required={payRequired}
              type="number"
              inputMode="numeric"
              placeholder={hourly ? 'e.g. 28' : 'e.g. 60000'}
              error={errors.salary_min?.message}
              {...register('salary_min')}
            />
            <Input
              label="Maximum"
              type="number"
              inputMode="numeric"
              placeholder={hourly ? 'e.g. 32' : 'e.g. 80000'}
              error={errors.salary_max?.message}
              {...register('salary_max', { onBlur: () => trigger('salary_max') })}
            />
          </div>
          <p id="salary-help" className="text-text-muted mt-1 text-sm">
            {payRequired
              ? 'Minimum is required for permanent and fixed-term jobs. Maximum is optional; for a fixed salary, leave it blank or enter the same figure.'
              : `Leave blank if negotiable or you prefer not to say. For a fixed ${hourly ? 'rate' : 'salary'}, enter the same figure twice.`}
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
