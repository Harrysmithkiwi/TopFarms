import { useRef, type KeyboardEvent } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Milk,
  Beef,
  Wheat,
  PawPrint,
  Layers,
  Apple,
  Grape,
  TreePine,
  Tractor,
  Check,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/utils'

// Phase 3 Task 3.3. This step offered dairy and sheep_beef only — a v1.0
// leftover. jobs_sector_check accepts six sectors, FARM_TYPE_OPTIONS in
// domain.ts already lists exactly those six, and the landing strip now
// advertises five of them. An employer arriving from a "Cropping" card could
// not say they run a cropping farm. Same incoherence as D7, pointing the other
// way, so it is closed the same way: match the database.
const schema = z.object({
  farm_type: z.enum(
    [
      'dairy',
      'sheep_beef',
      'cropping',
      'deer',
      'mixed',
      'horticulture',
      'viticulture',
      'forestry',
      'other',
    ],
    {
      required_error: 'Choose the type of farm you run',
    },
  ),
})

type FormData = z.infer<typeof schema>

interface Step1Props {
  onComplete: (data: FormData) => void
  defaultValues?: Partial<FormData>
}

// Lucide glyphs, not emoji: emoji render differently on every platform and
// carry no accessible name (banned in the admin uplift; the same rule applies
// to the public surfaces).
const FARM_TYPES = [
  {
    value: 'dairy' as const,
    label: 'Dairy cattle',
    Icon: Milk,
    description: 'Dairy farming, milking operations, herd management',
  },
  {
    value: 'sheep_beef' as const,
    label: 'Sheep & beef',
    Icon: Beef,
    description: 'Sheep and beef cattle farming, pastoral operations',
  },
  {
    value: 'cropping' as const,
    label: 'Cropping',
    Icon: Wheat,
    description: 'Arable and cropping operations, harvest and machinery work',
  },
  {
    value: 'deer' as const,
    label: 'Deer',
    Icon: PawPrint,
    description: 'Deer farming, velvet and venison operations',
  },
  {
    value: 'mixed' as const,
    label: 'Mixed',
    Icon: Layers,
    description: 'More than one enterprise across the same property',
  },
  {
    value: 'horticulture' as const,
    label: 'Horticulture',
    Icon: Apple,
    description: 'Orchards, packhouses and covered crops',
  },
  {
    value: 'viticulture' as const,
    label: 'Viticulture',
    Icon: Grape,
    description: 'Vineyards, pruning, vintage and cellar work',
  },
  {
    value: 'forestry' as const,
    label: 'Forestry',
    Icon: TreePine,
    description: 'Planting, silviculture and harvesting',
  },
  {
    value: 'other' as const,
    label: 'Other',
    Icon: Tractor,
    description: 'Another primary-sector operation',
  },
]

export function Step1FarmType({ onComplete, defaultValues }: Step1Props) {
  const {
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      farm_type: defaultValues?.farm_type,
    },
  })

  const selectedType = watch('farm_type')
  const radios = useRef<(HTMLButtonElement | null)[]>([])
  // Roving tabindex (ARIA radio pattern): one tab stop for the group, the checked card or the
  // first when none is, and the arrow keys move and select within it.
  const tabStop = Math.max(
    0,
    FARM_TYPES.findIndex((t) => t.value === selectedType),
  )

  function select(index: number) {
    setValue('farm_type', FARM_TYPES[index].value, { shouldValidate: true })
    radios.current[index]?.focus()
  }

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = FARM_TYPES.length - 1
    const next =
      e.key === 'ArrowRight' || e.key === 'ArrowDown'
        ? index === last
          ? 0
          : index + 1
        : e.key === 'ArrowLeft' || e.key === 'ArrowUp'
          ? index === 0
            ? last
            : index - 1
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? last
              : null
    if (next === null) return
    e.preventDefault()
    select(next)
  }

  return (
    <form onSubmit={handleSubmit(onComplete)} className="space-y-6">
      <div>
        <h2 id="farm-type-legend" className="text-text text-lg font-bold">
          What type of farm do you run?
        </h2>
        <p className="text-text-muted mt-1 text-sm">This changes which fields you see next.</p>
      </div>

      {/* A radiogroup, because that is what this control IS: pick exactly one of six.
          It previously rendered six plain buttons whose only selected-state signal was a
          border colour, with no aria-pressed, aria-checked or grouping. A screen-reader
          user could not tell which farm type they had chosen - on the FIRST step of
          employer onboarding. axe cannot catch this (it does not require a selected state
          on a button), so it took the DESIGN.md §5 judgement pass to find it, during the
          pre-launch UAT on live prod, 2026-08-24. */}
      <div
        className="grid grid-cols-1 gap-4 sm:grid-cols-2"
        role="radiogroup"
        aria-labelledby="farm-type-legend"
        aria-required="true"
        aria-invalid={errors.farm_type ? true : undefined}
        aria-describedby={errors.farm_type ? 'farm-type-error' : undefined}
      >
        {FARM_TYPES.map((type, index) => {
          const checked = selectedType === type.value
          return (
            <button
              key={type.value}
              ref={(el) => {
                radios.current[index] = el
              }}
              type="button"
              role="radio"
              aria-checked={checked}
              tabIndex={index === tabStop ? 0 : -1}
              onClick={() => select(index)}
              onKeyDown={(e) => onKeyDown(e, index)}
              className={cn(
                'rounded-12 relative flex min-h-11 w-full cursor-pointer flex-col items-center gap-3 border-2 p-5 text-center',
                'transition-[border-color,background-color] duration-150 ease-out',
                'focus-visible:outline-brand focus-visible:outline-2 focus-visible:outline-offset-2',
                checked
                  ? 'border-brand-accent bg-brand-50'
                  : 'border-border bg-surface hover:border-border-strong',
              )}
            >
              <type.Icon className="text-brand-accent h-8 w-8" aria-hidden="true" />
              {/* Phrasing content only: a heading inside a button is invalid and put six
                  headings into the page outline. */}
              <span className="block">
                <span className="font-body text-text block text-base font-bold">{type.label}</span>
                <span className="text-text-muted mt-0.5 block text-sm">{type.description}</span>
              </span>

              <span
                aria-hidden="true"
                className={cn(
                  'absolute top-3 right-3 flex h-5 w-5 items-center justify-center rounded-full border-2',
                  'transition-[border-color,background-color] duration-150 ease-out',
                  checked ? 'border-brand bg-brand' : 'border-border-strong bg-surface',
                )}
              >
                {checked && <Check className="text-text-on-brand h-3 w-3" strokeWidth={3} />}
              </span>
            </button>
          )
        })}
      </div>

      {errors.farm_type && (
        <p id="farm-type-error" role="alert" className="text-danger-text-on-bg font-body text-sm">
          {errors.farm_type.message}
        </p>
      )}

      <div className="flex justify-end pt-2">
        <Button type="submit" variant="primary" size="md">
          Continue
        </Button>
      </div>
    </form>
  )
}
