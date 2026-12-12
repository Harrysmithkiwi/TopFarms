import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/Button'
import { Dialog, DialogClose } from '@/components/ui/Dialog'
import { supabase } from '@/lib/supabase'

export interface ReplaceOldestModalProps {
  isOpen: boolean
  onClose: () => void
  onReplaced: () => void
  /** User who hit the cap. */
  userId: string
  /** Pending save: name + URLSearchParams snapshot waiting to insert after delete. */
  pending: { name: string; searchParams: string } | null
}

/**
 * Phase 17 SRCH-13 — 10-cap replace-oldest modal.
 *
 * Triggered when the user hits the soft cap (count >= 10). Shows the OLDEST
 * saved-search name + Cancel + Replace CTAs. Replace deletes the oldest then
 * inserts the pending search. Cancel closes the modal without DB writes.
 *
 * Race tradeoff: two tabs hitting cap simultaneously can drift to count=11
 * (acceptable per 17-RESEARCH §6 / Pitfall 5).
 *
 * Built on ui/Dialog; `if (!isOpen) return null` keeps unmount-on-close.
 */
export function ReplaceOldestModal({
  isOpen,
  onClose,
  onReplaced,
  userId,
  pending,
}: ReplaceOldestModalProps) {
  const [oldest, setOldest] = useState<{ id: string; name: string } | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!isOpen || !userId) return
    let cancelled = false
    ;(async () => {
      const { data } = await supabase
        .from('saved_searches')
        .select('id, name')
        .eq('user_id', userId)
        .order('created_at', { ascending: true })
        .limit(1)
        .single()
      if (cancelled) return
      setOldest((data as { id: string; name: string } | null) ?? null)
    })()
    return () => {
      cancelled = true
    }
  }, [isOpen, userId])

  if (!isOpen) return null

  async function handleReplace() {
    if (!oldest || !pending) return
    setSubmitting(true)
    try {
      // Delete oldest first
      const { error: delError } = await supabase.from('saved_searches').delete().eq('id', oldest.id)
      if (delError) {
        toast.error('Could not replace — please try again.')
        return
      }
      // Insert new
      const { error: insError } = await supabase.from('saved_searches').insert({
        user_id: userId,
        name: pending.name,
        search_params: pending.searchParams,
      })
      if (insError) {
        toast.error('Could not save replacement — please try again.')
        return
      }
      toast.success(`Replaced "${oldest.name}" with "${pending.name}"`)
      onReplaced()
      onClose()
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose()}
      title="Replace oldest saved search?"
      footer={
        <>
          <DialogClose asChild>
            <Button type="button" variant="outline" size="md" disabled={submitting}>
              Cancel
            </Button>
          </DialogClose>
          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={handleReplace}
            disabled={!oldest || !pending}
            pending={submitting}
          >
            Replace oldest
          </Button>
        </>
      }
    >
      <p className="text-text-muted text-sm">
        You've reached 10 saved searches. Replace the oldest one
        {oldest ? (
          <>
            {' '}
            (<strong className="text-text">"{oldest.name}"</strong>)
          </>
        ) : null}{' '}
        or delete one first?
      </p>
    </Dialog>
  )
}
