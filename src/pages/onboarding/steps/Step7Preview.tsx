import { Button } from '@/components/ui/Button'
import {
  ACCOMMODATION_EXTRAS_OPTIONS,
  CALVING_SYSTEM_OPTIONS,
  CAREER_DEV_OPTIONS,
  DISTANCE_OPTIONS,
  FARM_TYPE_OPTIONS,
  HIRING_FREQUENCY_OPTIONS,
  OWNERSHIP_TYPE_OPTIONS,
  SHED_TYPES,
  labelFrom,
} from '@/types/domain'
import type { EmployerProfileData } from '../EmployerOnboarding'

interface Step7Props {
  onComplete: () => void
  onBack?: () => void
  onGoToStep: (step: number) => void
  profileData: EmployerProfileData
}

type Options = readonly { value: string; label: string }[]

// ponytail: these three lists are inline in Step2/Step4 and not exported; copies until they
// move to domain.ts. labelFrom() still degrades an unmapped value to readable text.
const MILKING_FREQUENCY_OPTIONS: Options = [
  { value: 'once_a_day', label: 'Once a day' },
  { value: 'twice_a_day', label: 'Twice a day' },
  { value: 'three_a_day', label: 'Three a day' },
]
const ACCOMMODATION_TYPE_OPTIONS: Options = [
  { value: 'house', label: 'House' },
  { value: 'flat', label: 'Flat' },
  { value: 'cottage', label: 'Cottage' },
  { value: 'unit', label: 'Unit' },
  { value: 'room', label: 'Room' },
  { value: 'other', label: 'Other' },
]
const PARTNER_ROLE_OPTIONS: Options = [
  { value: 'farm_worker', label: 'Farm worker' },
  { value: 'domestic', label: 'Domestic or household' },
  { value: 'admin', label: 'Farm admin' },
  { value: 'other', label: 'Other' },
]
const VEHICLE_TYPE_OPTIONS: Options = [
  { value: 'farm_vehicle', label: 'Farm vehicle' },
  { value: 'car', label: 'Car' },
  { value: 'motorbike', label: 'Motorbike' },
  { value: 'atv', label: 'ATV or quad bike' },
]

const labels = (options: Options, values?: string[] | null) =>
  values?.length ? values.map((v) => labelFrom(options, v)).join(', ') : undefined

const nzd = (n: number) => `$${n.toLocaleString('en-NZ')}`

function salaryRange(min?: number, max?: number): string | undefined {
  if (min && max) return `${nzd(min)} to ${nzd(max)}`
  if (min) return `From ${nzd(min)}`
  if (max) return `Up to ${nzd(max)}`
  return undefined
}

interface SectionProps {
  title: string
  stepIndex: number
  onGoToStep: (step: number) => void
  children: React.ReactNode
}

function PreviewSection({ title, stepIndex, onGoToStep, children }: SectionProps) {
  return (
    <section className="border-border border-b pb-4 last:border-0 last:pb-0">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="font-body text-text text-[13px] font-bold">{title}</h3>
        <button
          type="button"
          onClick={() => onGoToStep(stepIndex)}
          aria-label={`Edit ${title.toLowerCase()}`}
          className="font-body text-brand-hover hover:text-brand-900 focus-visible:outline-brand -mr-2 min-h-11 min-w-11 rounded-8 px-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          Edit
        </button>
      </div>
      <dl className="space-y-1.5">{children}</dl>
    </section>
  )
}

interface DataRowProps {
  label: string
  value?: string | number | boolean | null
}

function DataRow({ label, value }: DataRowProps) {
  if (value === undefined || value === null || value === '') return null
  const displayValue = typeof value === 'boolean' ? (value ? 'Yes' : 'No') : String(value)

  return (
    <div className="flex flex-col text-[13px] sm:flex-row sm:gap-2">
      <dt className="text-text-muted shrink-0 sm:w-40">{label}</dt>
      <dd className="text-text font-body min-w-0 break-words">{displayValue}</dd>
    </div>
  )
}

export function Step7Preview({ onComplete, onBack, onGoToStep, profileData: p }: Step7Props) {
  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    onComplete()
  }

  const expires = p.inz_accreditation_expires
    ? new Date(p.inz_accreditation_expires).toLocaleDateString('en-NZ', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : undefined

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <h2 className="text-text text-lg font-bold">Review your profile</h2>
      </div>

      <div className="space-y-4">
        <PreviewSection title="Farm type" stepIndex={0} onGoToStep={onGoToStep}>
          <DataRow label="Type" value={labelFrom(FARM_TYPE_OPTIONS, p.farm_type)} />
        </PreviewSection>

        <PreviewSection title="Farm details" stepIndex={1} onGoToStep={onGoToStep}>
          <DataRow label="Farm name" value={p.farm_name} />
          <DataRow label="Farm types" value={labels(FARM_TYPE_OPTIONS, p.farm_types)} />
          <DataRow label="Region" value={p.region} />
          <DataRow label="Herd size" value={p.herd_size} />
          <DataRow label="Shed type" value={labels(SHED_TYPES, p.shed_type)} />
          <DataRow
            label="Milking frequency"
            value={labelFrom(MILKING_FREQUENCY_OPTIONS, p.milking_frequency)}
          />
          <DataRow label="Breed" value={p.breed} />
          <DataRow
            label="Property size"
            value={p.property_size_ha ? `${p.property_size_ha} ha` : undefined}
          />
          <DataRow label="Ownership type" value={labels(OWNERSHIP_TYPE_OPTIONS, p.ownership_type)} />
          <DataRow label="INZ accredited" value={p.inz_accredited} />
          {p.inz_accredited && <DataRow label="Accreditation expires" value={expires} />}
        </PreviewSection>

        <PreviewSection title="Culture and team" stepIndex={2} onGoToStep={onGoToStep}>
          <DataRow label="About the farm" value={p.about_farm} />
          <DataRow label="Culture" value={p.culture_description} />
          <DataRow label="Team size" value={p.team_size} />
          <DataRow label="Calving system" value={labelFrom(CALVING_SYSTEM_OPTIONS, p.calving_system)} />
          <DataRow label="Nearest town" value={p.nearest_town} />
          <DataRow
            label="Distance from town"
            value={labelFrom(DISTANCE_OPTIONS, p.distance_from_town_km)}
          />
          {!p.about_farm && !p.culture_description && !p.team_size && (
            <div className="text-[13px]">
              <dt className="sr-only">Culture and team</dt>
              <dd className="text-text-subtle">Not provided</dd>
            </div>
          )}
        </PreviewSection>

        <PreviewSection title="Work and accommodation" stepIndex={3} onGoToStep={onGoToStep}>
          <DataRow label="Accommodation" value={p.accommodation_available} />
          {p.accommodation_available && (
            <>
              <DataRow
                label="Accommodation type"
                value={labelFrom(ACCOMMODATION_TYPE_OPTIONS, p.accommodation_type)}
              />
              <DataRow
                label="Extras"
                value={labels(ACCOMMODATION_EXTRAS_OPTIONS, p.accommodation_extras)}
              />
            </>
          )}
          <DataRow label="Couples welcome" value={p.couples_welcome} />
          {p.couples_welcome && (
            <DataRow label="Partner's role" value={labelFrom(PARTNER_ROLE_OPTIONS, p.partner_role)} />
          )}
          <DataRow label="Vehicle provided" value={p.vehicle_provided} />
          {p.vehicle_provided && (
            <DataRow label="Vehicle types" value={labels(VEHICLE_TYPE_OPTIONS, p.vehicle_types)} />
          )}
          <DataRow label="Broadband" value={p.broadband_available} />
          <DataRow label="Career development" value={labels(CAREER_DEV_OPTIONS, p.career_development)} />
          <DataRow
            label="Hiring frequency"
            value={labelFrom(HIRING_FREQUENCY_OPTIONS, p.hiring_frequency)}
          />
          <DataRow label="Salary range" value={salaryRange(p.salary_min, p.salary_max)} />
        </PreviewSection>
      </div>

      <div className="flex justify-between pt-2">
        {onBack && (
          <Button type="button" variant="ghost" size="md" onClick={onBack}>
            Back
          </Button>
        )}
        <Button type="submit" variant="primary" size="md" className={onBack ? '' : 'ml-auto'}>
          Complete profile
        </Button>
      </div>
    </form>
  )
}
