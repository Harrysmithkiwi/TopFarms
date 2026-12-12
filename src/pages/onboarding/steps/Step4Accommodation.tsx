import { useForm, Controller } from 'react-hook-form'
import { z } from 'zod'
import { optionalNumber } from '@/lib/zodHelpers'
import { zodResolver } from '@hookform/resolvers/zod'
import { Toggle } from '@/components/ui/Toggle'
import { Select } from '@/components/ui/Select'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { ChipSelector } from '@/components/ui/ChipSelector'
import {
  CAREER_DEV_OPTIONS,
  ACCOMMODATION_EXTRAS_OPTIONS,
  HIRING_FREQUENCY_OPTIONS,
} from '@/types/domain'

// Annual NZD. The ceiling catches a stray extra zero, not a real salary.
const SALARY_MAX = 500000
function salaryNumber() {
  return z.coerce
    .number({ invalid_type_error: 'Enter a number' })
    .int('Enter whole dollars')
    .min(1, 'Enter an amount above 0')
    .max(SALARY_MAX, `Enter ${SALARY_MAX.toLocaleString('en-NZ')} or less`)
}

// ponytail: null clears the column on upsert; undefined is dropped and keeps the old value.
// Goes when EmployerProfileData allows null.
const CLEARED = null as unknown as undefined

const schema = z
  .object({
    // Career development section (EONB-04)
    career_development: z.array(z.string()).optional(),
    hiring_frequency: z.string().optional(),
    couples_welcome: z.boolean().optional(),
    partner_role: z.string().optional(),
    // Accommodation section (EONB-06)
    accommodation_available: z.boolean(),
    accommodation_type: z.string().optional(),
    accommodation_extras: z.array(z.string()).optional(),
    vehicle_provided: z.boolean().optional(),
    vehicle_types: z.array(z.string()).optional(),
    broadband_available: z.boolean().optional(),
    // Salary section (EONB-07)
    salary_min: optionalNumber(salaryNumber()),
    salary_max: optionalNumber(salaryNumber()),
  })
  .refine((d) => !d.salary_min || !d.salary_max || d.salary_min < d.salary_max, {
    message: 'Make the maximum higher than the minimum',
    path: ['salary_max'],
  })

type FormData = z.infer<typeof schema>

interface Step4Props {
  onComplete: (data: FormData) => void
  onBack?: () => void
  defaultValues?: Partial<FormData>
}

const PARTNER_ROLE_OPTIONS = [
  { value: 'farm_worker', label: 'Farm worker' },
  { value: 'domestic', label: 'Domestic or household' },
  { value: 'admin', label: 'Farm admin' },
  { value: 'other', label: 'Other' },
]

const VEHICLE_TYPE_OPTIONS = [
  { value: 'farm_vehicle', label: 'Farm vehicle' },
  { value: 'car', label: 'Car' },
  { value: 'motorbike', label: 'Motorbike' },
  { value: 'atv', label: 'ATV or quad bike' },
]

const ACCOMMODATION_TYPE_OPTIONS = [
  { value: 'house', label: 'House' },
  { value: 'flat', label: 'Flat' },
  { value: 'cottage', label: 'Cottage' },
  { value: 'unit', label: 'Unit' },
  { value: 'room', label: 'Room' },
  { value: 'other', label: 'Other' },
]

export function Step4Accommodation({ onComplete, onBack, defaultValues }: Step4Props) {
  const {
    handleSubmit,
    control,
    watch,
    register,
    trigger,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      career_development: defaultValues?.career_development ?? [],
      hiring_frequency: defaultValues?.hiring_frequency ?? '',
      couples_welcome: defaultValues?.couples_welcome ?? false,
      partner_role: defaultValues?.partner_role ?? '',
      accommodation_available: defaultValues?.accommodation_available ?? false,
      accommodation_type: defaultValues?.accommodation_type ?? '',
      accommodation_extras: defaultValues?.accommodation_extras ?? [],
      vehicle_provided: defaultValues?.vehicle_provided ?? false,
      vehicle_types: defaultValues?.vehicle_types ?? [],
      broadband_available: defaultValues?.broadband_available ?? false,
      salary_min: defaultValues?.salary_min ?? undefined,
      salary_max: defaultValues?.salary_max ?? undefined,
    },
  })

  const couplesOn = watch('couples_welcome')
  const vehicleOn = watch('vehicle_provided')
  const accommodationAvailable = watch('accommodation_available')

  // react-hook-form keeps the value of a field that was shown and then hidden, so switching a
  // branch off would still save its answers: accommodation_available = false with a house type.
  function submit(data: FormData) {
    onComplete({
      ...data,
      ...(data.couples_welcome ? {} : { partner_role: CLEARED }),
      ...(data.accommodation_available
        ? {}
        : { accommodation_type: CLEARED, accommodation_extras: [] }),
      ...(data.vehicle_provided ? {} : { vehicle_types: [] }),
    })
  }

  const row = 'border-border bg-surface rounded-12 border p-4'
  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-6">
      <h2 className="text-text text-lg font-bold">Work and accommodation</h2>

      <div className="space-y-5">
        <Controller
          control={control}
          name="career_development"
          render={({ field }) => (
            <ChipSelector
              label="Career development opportunities"
              options={CAREER_DEV_OPTIONS}
              value={field.value ?? []}
              onChange={field.onChange}
              mode="multi"
              columns={2}
            />
          )}
        />

        <Controller
          control={control}
          name="hiring_frequency"
          render={({ field }) => (
            <Select
              label="How often do you hire?"
              options={HIRING_FREQUENCY_OPTIONS}
              value={field.value}
              onValueChange={field.onChange}
            />
          )}
        />

        {/* Toggle rows: the visible text is the switch's own label (clickable, one name),
            not a <p> beside a switch carrying a duplicate aria-label. */}
        <div className={row}>
          <Controller
            control={control}
            name="couples_welcome"
            render={({ field }) => (
              <Toggle
                id="couples_welcome"
                label="Couples welcome"
                description="Say whether you can take on a working couple."
                checked={field.value}
                onCheckedChange={field.onChange}
              />
            )}
          />
          {couplesOn && (
            <div className="mt-4">
              <Controller
                control={control}
                name="partner_role"
                render={({ field }) => (
                  <Select
                    label="Partner's role"
                    options={PARTNER_ROLE_OPTIONS}
                    value={field.value}
                    onValueChange={field.onChange}
                  />
                )}
              />
            </div>
          )}
        </div>

        <div className={row}>
          <Controller
            control={control}
            name="accommodation_available"
            render={({ field }) => (
              <Toggle
                id="accommodation_available"
                label="Accommodation provided"
                description="On-site or nearby housing for workers."
                checked={field.value}
                onCheckedChange={field.onChange}
              />
            )}
          />
          {accommodationAvailable && (
            <div className="mt-4 space-y-4">
              <Controller
                control={control}
                name="accommodation_type"
                render={({ field }) => (
                  <Select
                    label="Accommodation type"
                    placeholder="Select type"
                    options={ACCOMMODATION_TYPE_OPTIONS}
                    value={field.value}
                    onValueChange={field.onChange}
                  />
                )}
              />
              <Controller
                control={control}
                name="accommodation_extras"
                render={({ field }) => (
                  <ChipSelector
                    label="Accommodation extras"
                    options={ACCOMMODATION_EXTRAS_OPTIONS}
                    value={field.value ?? []}
                    onChange={field.onChange}
                    mode="multi"
                    columns={2}
                  />
                )}
              />
            </div>
          )}
        </div>

        <div className={row}>
          <Controller
            control={control}
            name="vehicle_provided"
            render={({ field }) => (
              <Toggle
                id="vehicle_provided"
                label="Vehicle provided"
                description="A farm vehicle or help with transport."
                checked={field.value}
                onCheckedChange={field.onChange}
              />
            )}
          />
          {vehicleOn && (
            <div className="mt-4">
              <Controller
                control={control}
                name="vehicle_types"
                render={({ field }) => (
                  <ChipSelector
                    label="Vehicle types"
                    options={VEHICLE_TYPE_OPTIONS}
                    value={field.value ?? []}
                    onChange={field.onChange}
                    mode="multi"
                    columns="inline"
                  />
                )}
              />
            </div>
          )}
        </div>

        <div className={row}>
          <Controller
            control={control}
            name="broadband_available"
            render={({ field }) => (
              <Toggle
                id="broadband_available"
                label="Broadband available"
                description="Internet on the farm or in the accommodation."
                checked={field.value}
                onCheckedChange={field.onChange}
              />
            )}
          />
        </div>

        <fieldset>
          <legend className="font-body text-text mb-1 text-base font-bold">Salary range</legend>
          <p className="text-text-muted font-body mb-3 text-sm">NZ dollars a year, before tax.</p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              id="salary_min"
              label="Minimum"
              type="number"
              inputMode="numeric"
              placeholder="55000"
              startAdornment="$"
              error={errors.salary_min?.message}
              {...register('salary_min')}
            />
            <Input
              id="salary_max"
              label="Maximum"
              type="number"
              inputMode="numeric"
              placeholder="75000"
              startAdornment="$"
              error={errors.salary_max?.message}
              {...register('salary_max', { onBlur: () => trigger('salary_max') })}
            />
          </div>
        </fieldset>
      </div>

      <div className="flex justify-between pt-2">
        {onBack && (
          <Button type="button" variant="ghost" size="md" onClick={onBack}>
            Back
          </Button>
        )}
        <Button type="submit" variant="primary" size="md" className={onBack ? '' : 'ml-auto'}>
          Continue
        </Button>
      </div>
    </form>
  )
}
