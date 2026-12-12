import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Dialog, DialogClose } from '@/components/ui/Dialog'
import { supabase } from '@/lib/supabase'
import { snapshotFilters, deriveAutoName } from '@/lib/savedSearch'

const schema = z.object({
  name: z.string().min(1, 'Name required').max(100, 'Name too long (max 100 characters)'),
})
type FormValues = z.infer<typeof schema>

export interface SaveSearchModalProps {
  isOpen: boolean
  onClose: () => void
  onSaved: (id: string) => void
  /** From useSearchParams() — full URL state at time of open */
  searchParams: URLSearchParams
  /** Authenticated user id (saver). Save button hidden by parent when null. */
  userId: string
}

/**
 * Phase 17 SRCH-13 — save current /jobs filter state as a named saved search.
 *
 * Built on ui/Dialog (focus, Escape, outside click). Keeps `if (!isOpen) return null`
 * for clean unmount-on-close (Pitfall 3 in 17-RESEARCH.md — prevents stale RHF defaultValues
 * on re-open).
 *
 * StatusBanner is NOT used (variant enum is FIXED, no 'error' member).
 * Inline role="alert" div pattern from Phase 20.1 AdminLoginPage / Phase 20-05 ProfileDrawer.
 */
export function SaveSearchModal({
  isOpen,
  onClose,
  onSaved,
  searchParams,
  userId,
}: SaveSearchModalProps) {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: deriveAutoName(searchParams) },
  })

  if (!isOpen) return null

  const nameValue = watch('name') ?? ''
  const submitDisabled = isSubmitting || nameValue.trim().length === 0

  async function onSubmit(values: FormValues) {
    const params = snapshotFilters(searchParams)
    const { data, error } = await supabase
      .from('saved_searches')
      .insert({
        user_id: userId,
        name: values.name.trim(),
        search_params: params,
      })
      .select('id')
      .single()

    if (error) {
      // Surface persistence error inline (mirrors RHF errors styling — Phase 20.1
      // AdminLoginPage precedent. StatusBanner has FIXED variant union with no
      // 'error' member, so we use an inline role="alert" div with --color-danger
      // tokens. Pitfall 3 from 17-RESEARCH.md.)
      setError('root', { message: 'Could not save — please try again.' })
      return
    }

    toast.success(`Saved "${values.name.trim()}"`)
    onSaved((data as { id: string }).id)
    onClose()
  }

  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose()}
      title="Save search"
      footer={
        <>
          <DialogClose asChild>
            <Button type="button" variant="outline" size="md" disabled={isSubmitting}>
              Cancel
            </Button>
          </DialogClose>
          <Button
            type="submit"
            form="save-search-form"
            variant="primary"
            size="md"
            disabled={submitDisabled}
            pending={isSubmitting}
          >
            Save
          </Button>
        </>
      }
    >
      <form id="save-search-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          label="Name"
          autoFocus
          {...register('name')}
          error={errors.name?.message}
          maxLength={100}
          placeholder="My saved search"
        />

        {/* Persistence error — inline role="alert" div with --color-danger
            tokens (Pitfall 3 — StatusBanner has fixed variant enum, no 'error'). */}
        {errors.root?.message && (
          <div
            role="alert"
            className="font-body bg-danger-bg text-danger-text-on-bg rounded-8 text-label px-3 py-2"
          >
            {errors.root.message}
          </div>
        )}
      </form>
    </Dialog>
  )
}
