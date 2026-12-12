import { useState } from 'react'
import { CheckCircle, Star } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/Button'
import { Dialog, DialogClose } from '@/components/ui/Dialog'

interface HireConfirmModalProps {
  candidateName: string
  feeDisplayAmount: string
  onConfirm: (rating: number | null) => Promise<void>
  onCancel: () => void
}

export function HireConfirmModal({
  candidateName,
  feeDisplayAmount,
  onConfirm,
  onCancel,
}: HireConfirmModalProps) {
  const [loading, setLoading] = useState(false)
  const [rating, setRating] = useState<number | null>(null)

  async function handleConfirm() {
    setLoading(true)
    try {
      await onConfirm(rating)
    } catch {
      toast.error('Could not confirm the hire. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onCancel()}
      title="Confirm hire"
      icon={<CheckCircle className="text-brand h-5 w-5" />}
      footer={
        <>
          <DialogClose asChild>
            <Button variant="outline" disabled={loading}>
              Go back
            </Button>
          </DialogClose>
          <Button variant="primary" onClick={handleConfirm} pending={loading}>
            Confirm hire
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <p className="font-body text-text-muted text-sm">
          Confirm hire of <span className="text-text font-bold">{candidateName}</span>?
        </p>

        {/* Invoice notice */}
        <div className="bg-warn-bg border-warn rounded-12 border-[1.5px] p-4">
          <p className="font-body text-text text-label">
            A placement fee invoice of{' '}
            <span className="font-bold">{feeDisplayAmount} NZD + GST</span> will be generated and
            sent to your email.
          </p>
          <p className="text-text-muted text-label mt-1.5">Payment due within 14 days.</p>
        </div>

        {/* Star rating (optional) */}
        <div className="space-y-2">
          <p id="hire-rating-label" className="font-body text-text-muted text-label font-medium">
            Rate your matching experience (optional)
          </p>
          <div role="group" aria-labelledby="hire-rating-label" className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setRating(n === rating ? null : n)}
                // 44px hit target (Phase 4.3) — glyph stays h-4, -my keeps row height
                className="-my-1 flex h-11 w-11 items-center justify-center"
                aria-label={`Rate ${n} star${n !== 1 ? 's' : ''}`}
                aria-pressed={rating !== null && rating >= n}
              >
                <Star
                  className={cn(
                    'h-4 w-4',
                    // non-text 3:1 on white (W5-modals-06): accent green filled, subtle ink outline
                    (rating ?? 0) >= n ? 'fill-brand-accent text-brand-accent' : 'text-text-subtle',
                  )}
                />
              </button>
            ))}
          </div>
        </div>
      </div>
    </Dialog>
  )
}
