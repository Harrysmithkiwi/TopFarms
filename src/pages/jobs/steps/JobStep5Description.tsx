import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui/Button'
import { Textarea } from '@/components/ui/Textarea'

const schema = z.object({
  description_overview: z
    .string()
    .min(20, 'Please write at least 20 characters')
    .max(175, 'Maximum 175 characters'),
  description_daytoday: z.string().max(400, 'Maximum 400 characters').optional(),
  description_offer: z.string().max(400, 'Maximum 400 characters').optional(),
  description_ideal: z.string().max(400, 'Maximum 400 characters').optional(),
})

type FormData = z.infer<typeof schema>

interface Step5Props {
  onComplete: (data: FormData) => void
  onBack?: () => void
  defaultValues?: Partial<FormData>
}

export function JobStep5Description({ onComplete, onBack, defaultValues }: Step5Props) {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      description_overview: defaultValues?.description_overview ?? '',
      description_daytoday: defaultValues?.description_daytoday ?? '',
      description_offer: defaultValues?.description_offer ?? '',
      description_ideal: defaultValues?.description_ideal ?? '',
    },
  })

  const overview = watch('description_overview') ?? ''
  const daytoday = watch('description_daytoday') ?? ''
  const offer = watch('description_offer') ?? ''
  const ideal = watch('description_ideal') ?? ''

  // noValidate: the zod messages are the ones linked to the fields by aria-describedby.
  return (
    <form onSubmit={handleSubmit(onComplete)} className="space-y-6" noValidate>
      <div>
        <h2 className="text-lg font-semibold" style={{ color: 'var(--color-text)' }}>
          Job description
        </h2>
        <p className="mt-1 text-sm" style={{ color: 'var(--color-text-muted)' }}>
          Tell candidates about the role and what you are looking for
        </p>
      </div>

      <div className="space-y-5">
        <Textarea
          label="Role Overview"
          required
          placeholder="Describe the role and what you're looking for…"
          rows={5}
          maxLength={175}
          showCount
          value={overview}
          error={errors.description_overview?.message}
          {...register('description_overview')}
        />

        <Textarea
          label="Day-to-Day"
          placeholder="What does a typical day look like?"
          rows={5}
          maxLength={400}
          showCount
          value={daytoday}
          error={errors.description_daytoday?.message}
          {...register('description_daytoday')}
        />

        <Textarea
          label="What We Offer"
          placeholder="What makes this role and your farm special?"
          rows={5}
          maxLength={400}
          showCount
          value={offer}
          error={errors.description_offer?.message}
          {...register('description_offer')}
        />

        <Textarea
          label="Ideal Candidate"
          placeholder="Describe the ideal person for this role…"
          rows={5}
          maxLength={400}
          showCount
          value={ideal}
          error={errors.description_ideal?.message}
          {...register('description_ideal')}
        />
      </div>

      <div className="flex justify-between pt-2">
        {onBack && (
          <Button type="button" variant="ghost" size="md" onClick={onBack}>
            Back
          </Button>
        )}
        <Button type="submit" variant="primary" size="md" className={onBack ? '' : 'ml-auto'}>
          Save &amp; Continue
        </Button>
      </div>
    </form>
  )
}
