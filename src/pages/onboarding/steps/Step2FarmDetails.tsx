import { NZ_REGIONS } from '@/lib/constants'
import { useForm, useWatch, Controller } from 'react-hook-form'
import { z } from 'zod'
import { optionalNumber } from '@/lib/zodHelpers'
import { zodResolver } from '@hookform/resolvers/zod'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Button } from '@/components/ui/Button'
import { ChipSelector } from '@/components/ui/ChipSelector'
import { Toggle } from '@/components/ui/Toggle'
import { FARM_TYPE_OPTIONS, OWNERSHIP_TYPE_OPTIONS, SHED_TYPES } from '@/types/domain'

const HERD_MAX = 20000
const HECTARES_MAX = 250000
const FARM_NAME_MAX = 120

/** Today as YYYY-MM-DD in local time, the format `<input type="date">` reads and writes. */
function todayIso() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// ponytail: null is what clears a column on upsert (undefined keys are dropped, so the old value
// would stay). EmployerProfileData types these as `T | undefined`; widen it to allow null and
// this cast goes.
const CLEARED = null as unknown as undefined

/**
 * Shed type is a dairy concept. Requiring it unconditionally meant a Sheep & Beef (or cropping,
 * or deer) farmer could not finish onboarding at all — the form blocked on a field their farm
 * does not have, at the very front of the funnel. Same defect as the job wizard's step 2; the
 * rule is expressed twice because the two forms share no schema.
 *
 * `farm_types` is on this same form, so the condition reads straight off the submitted value.
 */
const schema = z
  .object({
    farm_name: z
      .string()
      .trim()
      .min(1, 'Enter your farm name')
      .max(FARM_NAME_MAX, `Keep it under ${FARM_NAME_MAX} characters`),
    region: z.string().min(1, 'Choose a region'),
    farm_types: z.array(z.string()).min(1, 'Choose at least one farm type'),
    ownership_type: z.array(z.string()).optional(),
    shed_type: z.array(z.string()),
    // Bounds for the dairy-only fields are checked below, only when dairy is ticked: react-hook-form
    // keeps a hidden field's value, so an invisible stale value must not block the step.
    herd_size: optionalNumber(z.coerce.number({ invalid_type_error: 'Enter a number' })),
    milking_frequency: z.string().optional(),
    breed: z.string().optional(),
    property_size_ha: optionalNumber(
      z.coerce
        .number({ invalid_type_error: 'Enter a number' })
        .int('Enter a whole number of hectares')
        .min(1, 'Enter at least 1 hectare')
        .max(HECTARES_MAX, `Enter ${HECTARES_MAX.toLocaleString('en-NZ')} or fewer`),
    ),
    // Seeker gap G-13. Mirrors the DB CHECK in 091: claiming accreditation requires saying
    // until when, because a lapsed claim is worse than none — a migrant who relies on it has
    // wasted an application fee and possibly a season.
    inz_accredited: z.boolean().optional(),
    inz_accreditation_expires: z.string().optional(),
  })
  .superRefine((d, ctx) => {
    if (d.inz_accredited && !d.inz_accreditation_expires) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['inz_accreditation_expires'],
        message: 'Enter the date your accreditation expires',
      })
    }
    // A lapsed claim is worse than none (see above). YYYY-MM-DD compares as a string.
    if (d.inz_accredited && d.inz_accreditation_expires && d.inz_accreditation_expires < todayIso()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['inz_accreditation_expires'],
        message: 'This date has passed. Turn accreditation off until it is renewed.',
      })
    }
    const dairy = d.farm_types.includes('dairy')
    if (dairy && d.herd_size !== undefined) {
      const h = d.herd_size
      const message = !Number.isInteger(h)
        ? 'Enter a whole number'
        : h < 1
          ? 'Enter at least 1'
          : h > HERD_MAX
            ? `Enter ${HERD_MAX.toLocaleString('en-NZ')} or fewer`
            : null
      if (message) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['herd_size'], message })
    }
    if (dairy && d.shed_type.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['shed_type'],
        message: 'Choose a shed type',
      })
    }
  })

type FormData = z.infer<typeof schema>

interface Step2Props {
  onComplete: (data: FormData) => void
  onBack?: () => void
  defaultValues?: Partial<Omit<FormData, 'ownership_type'>> & {
    ownership_type?: string | string[]
    farm_types?: string[]
  }
}

// Region list DELETED here: it was a hand-written copy of NZ_REGIONS, and this component
// writes the column compute_match_score compares by exact string equality. Two copies is how
// the Manawatū macron diverged in the first place.

const MILKING_FREQUENCY_OPTIONS = [
  { value: 'once_a_day', label: 'Once a day' },
  { value: 'twice_a_day', label: 'Twice a day' },
  { value: 'three_a_day', label: 'Three a day' },
]

export function Step2FarmDetails({ onComplete, onBack, defaultValues }: Step2Props) {
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      farm_name: defaultValues?.farm_name ?? '',
      region: defaultValues?.region ?? '',
      farm_types: defaultValues?.farm_types ?? [],
      ownership_type: Array.isArray(defaultValues?.ownership_type)
        ? defaultValues.ownership_type
        : defaultValues?.ownership_type
          ? [defaultValues.ownership_type]
          : [],
      shed_type: defaultValues?.shed_type ?? [],
      herd_size: defaultValues?.herd_size ?? undefined,
      milking_frequency: defaultValues?.milking_frequency ?? '',
      breed: defaultValues?.breed ?? '',
      property_size_ha: defaultValues?.property_size_ha ?? undefined,
      // The shell passes these; dropping them here showed a returning employer's accreditation
      // as off, and their next save would then write that blank back.
      inz_accredited: defaultValues?.inz_accredited ?? false,
      inz_accreditation_expires: defaultValues?.inz_accreditation_expires ?? '',
    },
  })

  // Step 1 seeds farm_types, so this group arrives already answered and only needs editing.
  // The dairy questions follow it live: untick dairy and they go away.
  const farmTypes = useWatch({ control, name: 'farm_types' }) ?? []
  const isAccredited = useWatch({ control, name: 'inz_accredited' }) ?? false
  const showsDairyFields = farmTypes.includes('dairy')

  // Clear what is hidden, so a value picked before the farm type was narrowed (or before
  // accreditation was switched off) cannot be saved against a farm that never showed it.
  function submit(data: FormData) {
    const cleaned = showsDairyFields
      ? data
      : {
          ...data,
          shed_type: [],
          herd_size: CLEARED,
          milking_frequency: CLEARED,
          breed: CLEARED,
        }
    onComplete({
      ...cleaned,
      // `''` must never reach `inz_accreditation_expires`: it is a DATE column and Postgres
      // rejects an empty string with 22007, which fails the WHOLE step-2 upsert — every
      // field on the form, not just this one. Reachable without ever typing a date, because
      // react-hook-form keeps the value of a field that was mounted and then hidden (v7
      // `shouldUnregister` defaults to false), so toggling INZ accreditation ON and then OFF
      // leaves `''` here and `.optional()` accepts it. Cost a live signup 2026-08-21.
      // Not a schema `.transform()` — that changes zod's output type away from its input
      // type and react-hook-form's resolver requires the two to match.
      // Accreditation off clears the date outright (091's CHECK allows null when false).
      inz_accreditation_expires: data.inz_accredited
        ? data.inz_accreditation_expires || undefined
        : CLEARED,
    })
  }

  const legend = 'font-body text-text mb-3 text-base font-bold'

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-8">
      <h2 className="text-text text-lg font-bold">Tell us about your farm</h2>

      <fieldset className="space-y-4">
        <legend className={legend}>Your farm</legend>

        <Controller
          control={control}
          name="farm_types"
          render={({ field }) => (
            <ChipSelector
              label="Farm type"
              hint="From the last step. Add any others you run."
              required
              options={FARM_TYPE_OPTIONS}
              value={field.value ?? []}
              onChange={field.onChange}
              mode="multi"
              columns={2}
              error={errors.farm_types?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="ownership_type"
          render={({ field }) => (
            <ChipSelector
              label="Ownership structure"
              options={OWNERSHIP_TYPE_OPTIONS}
              value={field.value ?? []}
              onChange={field.onChange}
              mode="multi"
              columns={2}
            />
          )}
        />

        <Input
          label="Farm name"
          required
          autoComplete="organization"
          maxLength={FARM_NAME_MAX}
          placeholder="e.g. Green Valley Farm"
          error={errors.farm_name?.message}
          {...register('farm_name')}
        />

        <Controller
          control={control}
          name="region"
          render={({ field }) => (
            <Select
              label="Region"
              required
              placeholder="Select a region"
              options={NZ_REGIONS.map((r) => ({ value: r, label: r }))}
              value={field.value}
              onValueChange={field.onChange}
              error={errors.region?.message}
            />
          )}
        />

        <Input
          id="property_size_ha"
          label="Property size"
          type="number"
          inputMode="numeric"
          placeholder="e.g. 250"
          helperText="In hectares"
          error={errors.property_size_ha?.message}
          endAdornment={
            <span
              aria-hidden="true"
              className="text-text-subtle pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm"
            >
              ha
            </span>
          }
          {...register('property_size_ha')}
        />
      </fieldset>

      {/* Dairy only. Herd, shed, milking and breed questions meant nothing to a cropping or
          deer farm, and shed type used to block them from finishing at all. */}
      {showsDairyFields && (
        <fieldset className="space-y-4">
          <legend className={legend}>Your dairy herd</legend>

          <Input
            id="herd_size"
            label="Herd size"
            type="number"
            inputMode="numeric"
            placeholder="e.g. 350"
            helperText="Cows milked at peak"
            error={errors.herd_size?.message}
            {...register('herd_size')}
          />

          <Controller
            control={control}
            name="shed_type"
            render={({ field }) => (
              <ChipSelector
                label="Shed type"
                required
                options={SHED_TYPES}
                value={field.value ?? []}
                onChange={field.onChange}
                mode="multi"
                columns="inline"
                error={errors.shed_type?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="milking_frequency"
            render={({ field }) => (
              <Select
                label="Milking frequency"
                placeholder="Select frequency"
                options={MILKING_FREQUENCY_OPTIONS}
                value={field.value}
                onValueChange={field.onChange}
              />
            )}
          />

          <Input
            id="breed"
            label="Breed"
            maxLength={80}
            placeholder="e.g. Friesian, Jersey, crossbred"
            error={errors.breed?.message}
            {...register('breed')}
          />
        </fieldset>
      )}

      {/* Seeker gap G-13. Across 23 real seeker posts, 30% are visa-touched and the question
          they keep asking in comments is not "will you sponsor" — it is "are you accredited",
          because without INZ accreditation a migrant cannot apply at all. Answering it here
          makes those seekers findable instead of them going farm by farm asking.
          The helper describes the whole group: Toggle takes no aria-describedby of its own. */}
      <fieldset className="space-y-3" aria-describedby="inz-help">
        <legend className={legend}>Visa sponsorship</legend>

        <Controller
          control={control}
          name="inz_accredited"
          render={({ field }) => (
            <Toggle
              id="inz_accredited"
              label="INZ accredited employer"
              checked={field.value ?? false}
              onCheckedChange={field.onChange}
            />
          )}
        />

        <p id="inz-help" className="text-text-subtle font-body text-sm">
          Lets you hire migrant workers on an Accredited Employer Work Visa. Job seekers can
          search for this.
        </p>

        {isAccredited && (
          <Input
            id="inz_accreditation_expires"
            label="Accreditation expires"
            type="date"
            required
            helperText="We show this to job seekers as your own statement. We check it against the Immigration New Zealand accredited-employer register when we review your NZBN, and clear it if we cannot confirm it. It stops showing once the date passes."
            error={errors.inz_accreditation_expires?.message}
            {...register('inz_accreditation_expires')}
          />
        )}
      </fieldset>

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
