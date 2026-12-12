import { useState } from 'react'
import { Lock } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/Button'
import type { PlacementFeeTier } from '@/types/domain'
import { Dialog, DialogClose } from '@/components/ui/Dialog'

interface PlacementFeeModalProps {
  candidateName: string
  feeTier: PlacementFeeTier
  feeAmount: number
  feeDisplayAmount: string
  feeTierLabel: string
  onConfirm: () => Promise<void>
  onCancel: () => void
}

export function PlacementFeeModal({
  candidateName,
  feeTier: _feeTier,
  feeAmount: _feeAmount,
  feeDisplayAmount,
  feeTierLabel,
  onConfirm,
  onCancel,
}: PlacementFeeModalProps) {
  const [loading, setLoading] = useState(false)

  async function handleConfirm() {
    setLoading(true)
    try {
      await onConfirm()
    } catch {
      toast.error('Failed to release contact details. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onCancel()}
      title="Shortlist candidate"
      icon={<Lock className="text-text-muted h-5 w-5" />}
      footer={
        <>
          <DialogClose asChild>
            <Button variant="outline" size="md" disabled={loading}>
              Keep current stage
            </Button>
          </DialogClose>
          <Button variant="primary" size="md" onClick={handleConfirm} pending={loading}>
            Shortlist and see contact details
          </Button>
        </>
      }
    >
      <div className="space-y-6">
        <p className="font-body text-text text-sm font-bold">{candidateName}</p>

        {/* Fee tier badge + fee amount */}
        <div className="space-y-2">
          <span className="font-body bg-warn-bg text-warn-text-on-bg text-label inline-block rounded-full px-2 py-1 font-medium">
            {feeTierLabel}
          </span>
          <p className="font-body text-text text-base font-bold">{feeDisplayAmount} NZD + GST</p>
        </div>

        <p className="font-body text-text-muted text-label">
          Shortlisting shows you their phone and email and records that you accept this fee. You pay
          it only if you hire them.
        </p>

        {/* Masked contact preview: shapes only, never a fabricated address (W5-modals-02) */}
        <p className="sr-only">Phone and email are hidden until you shortlist.</p>
        <div className="grid grid-cols-2 gap-x-6 gap-y-2" aria-hidden="true">
          <div>
            <span className="font-body text-text-subtle text-micro">Phone</span>
            <p className="text-text-muted text-label font-mono blur-sm select-none">••• ••• ••••</p>
          </div>
          <div>
            <span className="font-body text-text-subtle text-micro">Email</span>
            <p className="text-text-muted text-label font-mono blur-sm select-none">•••••@•••••</p>
          </div>
        </div>
      </div>
    </Dialog>
  )
}
