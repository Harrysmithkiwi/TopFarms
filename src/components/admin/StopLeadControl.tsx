import { useState } from 'react'
import { Ban } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/Button'
import { Dialog, DialogClose } from '@/components/ui/Dialog'

/**
 * L-15 · "Remove lead (STOP)" (rulings Q36, Q39, Q40, Q57).
 *
 * Harry clicks this when he reads a STOP, by email or DM. `admin_lead_stop` (migration 114)
 * hashes the lead's name, email, Facebook profile URL and post URL into `lead_suppression`,
 * then DELETES the row, its origin row, and any row reached through the same email or
 * profile. Only the hashes survive, and the Facebook import and lead harvest refuse anything
 * that matches them.
 *
 * Pass `leadId` for a promoted lead (Leads) or `stagingId` for a staged one (the seeker queue,
 * which never promotes). The confirm is the system's destructive Dialog (DESIGN.md, Dialog):
 * the delete cannot be undone, so Cancel is the only way out and an outside click does nothing.
 */
export function StopLeadControl({
  leadId,
  stagingId,
  name,
  onRemoved,
}: {
  leadId?: string
  stagingId?: string
  name?: string | null
  onRemoved: () => void
}) {
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function stop() {
    setBusy(true)
    setError(null)
    const { error: rpcError } = await supabase.rpc('admin_lead_stop', {
      p_lead_id: leadId ?? null,
      p_staging_id: stagingId ?? null,
    })
    setBusy(false)
    if (rpcError) {
      setError(`Not removed: ${rpcError.message}. Nothing was deleted; try again.`)
      return
    }
    setConfirming(false)
    toast.success('Lead removed. Only a hash is kept, so they will not come back in.')
    onRemoved()
  }

  return (
    <div className="space-y-2">
      <p className="text-label text-text-muted leading-5">
        Use this when they reply STOP. It deletes the lead and keeps only a hash of their
        details, so the Facebook import and harvest skip them from now on.
      </p>
      <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setConfirming(true)}>
        <Ban size={14} aria-hidden="true" />
        Remove lead (STOP)
      </Button>

      <Dialog
        open={confirming}
        onOpenChange={(open) => {
          if (!open && !busy) {
            setConfirming(false)
            setError(null)
          }
        }}
        tone="destructive"
        size="sm"
        title={`Remove ${name || 'this lead'}?`}
        description="Deletes the lead and every capture sharing their email or profile. Only a hash is kept. This cannot be undone."
        footer={
          <>
            <DialogClose asChild>
              <Button type="button" variant="outline" size="md" disabled={busy}>
                Cancel
              </Button>
            </DialogClose>
            <Button
              type="button"
              variant="primary"
              size="md"
              pending={busy}
              className="bg-danger hover:bg-danger-text-on-bg"
              onClick={() => void stop()}
            >
              Delete and keep hash
            </Button>
          </>
        }
      >
        {error && (
          <p role="alert" className="text-label text-danger-text-on-bg leading-5">
            {error}
          </p>
        )}
      </Dialog>
    </div>
  )
}
