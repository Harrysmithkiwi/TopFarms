import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Button } from '@/components/ui/Button'
import { FARM_TYPE_OPTIONS } from '@/types/domain'
import { NZ_REGIONS, roleLabel, ROLE_TYPES } from '@/lib/constants'

const schema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(100, 'Title too long'),
  sector: z.string().min(1, 'Please select a sector'),
  role_type: z.string().min(1, 'Select a role type'),
  contract_type: z.enum(['permanent', 'contract', 'casual'], {
    required_error: 'Select a contract type',
  }),
  start_date: z
    .string()
    .optional()
    .refine(
      // YYYY-MM-DD strings compare lexicographically; avoids UTC-vs-local drift.
      (v) => !v || v >= new Date().toLocaleDateString('en-CA'),
      'Start date cannot be in the past',
    ),
  region: z.string().min(1, 'Select a region'),
})

type FormData = z.infer<typeof schema>

interface Step1Props {
  onComplete: (data: FormData) => void
  defaultValues?: Partial<FormData>
  /** The parent's save is in flight. */
  pending?: boolean
}

// Shared with the seeker lane via lib/constants — see ROLE_TYPES there for why.
const ROLE_TYPE_OPTIONS = ROLE_TYPES.map((r) => ({ value: r, label: roleLabel(r) }))

const CONTRACT_TYPE_OPTIONS = [
  { value: 'permanent', label: 'Permanent' },
  { value: 'contract', label: 'Contract' },
  { value: 'casual', label: 'Casual' },
]

// Region list DELETED here: it was a hand-written copy of NZ_REGIONS, and this component
// writes the column compute_match_score compares by exact string equality. Two copies is how
// the Manawatū macron diverged in the first place.

export function JobStep1Basics({ onComplete, defaultValues, pending }: Step1Props) {
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: defaultValues?.title ?? '',
      sector: defaultValues?.sector ?? '',
      role_type: defaultValues?.role_type ?? '',
      contract_type: defaultValues?.contract_type,
      start_date: defaultValues?.start_date ?? '',
      region: defaultValues?.region ?? '',
    },
  })

  // W5-post-job-01/02/04: the step used to sit as a cream panel beside a dark "Why TopFarms?"
  // stat block, inset inside the wizard's white card (card in card in card, heading order
  // h1 → h3 → h2). It is now a plain form like the other seven steps; the one honest line from
  // the panel is the step's description.
  return (
    <form onSubmit={handleSubmit(onComplete)} className="space-y-6">
      <div>
        <h2 className="text-text text-lg font-bold">Job basics</h2>
        <p className="text-text-muted mt-1 text-sm">
          Listing is free and runs for 30 days. Start with the essentials.
        </p>
      </div>

      <div className="space-y-4">
        <Input
          label="Job title"
          required
          placeholder="e.g. Dairy farm manager"
          error={errors.title?.message}
          {...register('title')}
        />

        {/* Sector select */}
        <Controller
          control={control}
          name="sector"
          render={({ field }) => (
            <Select
              label="Sector"
              required
              placeholder="Select a sector"
              options={FARM_TYPE_OPTIONS}
              value={field.value}
              onValueChange={field.onChange}
              error={errors.sector?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="role_type"
          render={({ field }) => (
            <Select
              label="Role type"
              required
              placeholder="Select a role type"
              options={ROLE_TYPE_OPTIONS}
              value={field.value}
              onValueChange={field.onChange}
              error={errors.role_type?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="contract_type"
          render={({ field }) => (
            <Select
              label="Contract type"
              required
              placeholder="Select contract type"
              options={CONTRACT_TYPE_OPTIONS}
              value={field.value}
              onValueChange={field.onChange}
              error={errors.contract_type?.message}
            />
          )}
        />

        <Input
          label="Start date"
          type="date"
          min={new Date().toLocaleDateString('en-CA')}
          error={errors.start_date?.message}
          {...register('start_date')}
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
      </div>

      <div className="flex justify-end pt-2">
        <Button type="submit" variant="primary" size="md" pending={pending}>
          Save &amp; continue
        </Button>
      </div>
    </form>
  )
}
