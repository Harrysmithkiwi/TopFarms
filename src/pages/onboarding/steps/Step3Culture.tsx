import { useForm, Controller } from 'react-hook-form'
import { z } from 'zod'
import { optionalNumber } from '@/lib/zodHelpers'
import { zodResolver } from '@hookform/resolvers/zod'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { InfoBox } from '@/components/ui/InfoBox'
import { Button } from '@/components/ui/Button'
import { Textarea } from '@/components/ui/Textarea'
import { CALVING_SYSTEM_OPTIONS, DISTANCE_OPTIONS } from '@/types/domain'

const CULTURE_MAX = 175
const ABOUT_MAX = 400

const schema = z.object({
  culture_description: z.string().max(CULTURE_MAX, `Maximum ${CULTURE_MAX} characters`).optional(),
  team_size: optionalNumber(
    z.coerce
      .number({ invalid_type_error: 'Enter a number' })
      .int('Enter a whole number')
      .min(1, 'Enter at least 1')
      .max(1000, 'Enter 1,000 or fewer'),
  ),
  about_farm: z.string().max(ABOUT_MAX, `Maximum ${ABOUT_MAX} characters`).optional(),
  calving_system: z.string().optional(),
  nearest_town: z.string().optional(),
  distance_from_town_km: z.string().optional(),
})

type FormData = z.infer<typeof schema>

interface Step3Props {
  onComplete: (data: FormData) => void
  onBack?: () => void
  defaultValues?: Partial<FormData>
  /**
   * The farm types from step 2. Calving system is a dairy question; when this is given and has
   * no dairy, it is hidden and cleared. Omitted, the question shows (the old behaviour).
   */
  farmTypes?: string[]
}

// ponytail: null clears the column on upsert; undefined is dropped and keeps the old value.
// Goes when EmployerProfileData allows null.
const CLEARED = null as unknown as undefined

export function Step3Culture({ onComplete, onBack, defaultValues, farmTypes }: Step3Props) {
  const {
    register,
    handleSubmit,
    control,
    watch,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      culture_description: defaultValues?.culture_description ?? '',
      team_size: defaultValues?.team_size,
      about_farm: defaultValues?.about_farm ?? '',
      calving_system: defaultValues?.calving_system ?? '',
      nearest_town: defaultValues?.nearest_town ?? '',
      distance_from_town_km: defaultValues?.distance_from_town_km ?? '',
    },
  })

  const culture = watch('culture_description') ?? ''
  const about = watch('about_farm') ?? ''
  const distance = watch('distance_from_town_km')
  const showDistanceWarning = distance === '>30km' || distance === '>50km'
  const showsCalving = !farmTypes || farmTypes.includes('dairy')

  function submit(data: FormData) {
    onComplete(showsCalving ? data : { ...data, calving_system: CLEARED })
  }

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-6">
      <div>
        <h2 className="text-text text-lg font-bold">Farm culture and team</h2>
      </div>

      <div className="space-y-4">
        <Textarea
          id="culture_description"
          label="Work culture"
          rows={4}
          placeholder="Describe your farm's work culture and team environment…"
          maxLength={CULTURE_MAX}
          showCount
          value={culture}
          error={errors.culture_description?.message}
          {...register('culture_description')}
        />

        <Input
          label="Team size"
          type="number"
          inputMode="numeric"
          placeholder="e.g. 4"
          error={errors.team_size?.message}
          {...register('team_size')}
        />

        <Textarea
          id="about_farm"
          label="About your farm"
          rows={4}
          placeholder="Describe your farm — its history, location, what makes it special…"
          maxLength={ABOUT_MAX}
          showCount
          value={about}
          error={errors.about_farm?.message}
          {...register('about_farm')}
        />

        {showsCalving && (
          <Controller
            control={control}
            name="calving_system"
            render={({ field }) => (
              <Select
                label="Calving system"
                placeholder="Select calving system (optional)"
                options={CALVING_SYSTEM_OPTIONS}
                value={field.value}
                onValueChange={field.onChange}
              />
            )}
          />
        )}

        <Input
          label="Nearest town"
          autoComplete="address-level2"
          placeholder="e.g. Matamata"
          {...register('nearest_town')}
        />

        <div>
          <Controller
            control={control}
            name="distance_from_town_km"
            render={({ field }) => (
              <Select
                label="Distance from town"
                placeholder="Select distance"
                options={DISTANCE_OPTIONS}
                value={field.value}
                onValueChange={field.onChange}
              />
            )}
          />
          {showDistanceWarning && (
            <div className="mt-2">
              <InfoBox variant="warn">
                Remote locations may receive fewer applicants. Consider highlighting accommodation
                and transport options.
              </InfoBox>
            </div>
          )}
        </div>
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
