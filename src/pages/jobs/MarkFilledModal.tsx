import { useState, useEffect } from 'react'
import { CheckCircle, UserCircle } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/Button'
import { supabase } from '@/lib/supabase'
import { reportError } from '@/lib/observability'
import { Dialog, DialogClose } from '@/components/ui/Dialog'
import { ErrorState } from '@/components/ui/ErrorState'
import { SectionSkeleton } from '@/components/ui/Skeleton'

interface Applicant {
  id: string
  seeker_id: string
  status: string
  display_name: string
  match_score: number | null
}

interface MarkFilledModalProps {
  jobId: string
  isOpen: boolean
  onClose: () => void
  onFilled: () => void
}

/**
 * Modal for marking a job listing as filled.
 * Loads applicants for the job (Phase 3+ feature).
 * Allows employer to select hired candidate (if any). No hire-date field: mark_job_filled takes
 * no date, so collecting one would drop the employer's input (W5-modals-03).
 * Updates job status to 'filled' and optionally marks selected application as 'hired'.
 */
export function MarkFilledModal({ jobId, isOpen, onClose, onFilled }: MarkFilledModalProps) {
  const [applicants, setApplicants] = useState<Applicant[]>([])
  const [loadError, setLoadError] = useState(false)
  // Starts true so Confirm is never live for the frame before the list fetch begins.
  const [loadingApplicants, setLoadingApplicants] = useState(true)
  // undefined = not chosen yet; null = hired externally. No preselection when there are
  // applicants, so a hire is never recorded as external by default (W5-modals-08).
  const [selectedApplicantId, setSelectedApplicantId] = useState<string | null | undefined>(
    undefined,
  )
  const [reloadKey, setReloadKey] = useState(0)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!isOpen || !jobId) return

    async function loadApplicants() {
      setLoadingApplicants(true)
      setLoadError(false)
      try {
        const { data, error } = await supabase.rpc('get_applicants_for_job', { p_job_id: jobId })

        if (error) {
          reportError('mark filled: load applicants', error)
          // Phase 5.6: this modal is on the placement-fee path. "No applicants"
          // here means the employer cannot record a hire they actually made.
          setLoadError(true)
          setApplicants([])
          return
        }

        setApplicants((data as Applicant[]) ?? [])
      } finally {
        setLoadingApplicants(false)
      }
    }

    loadApplicants()
    setSelectedApplicantId(undefined)
  }, [isOpen, jobId, reloadKey])

  async function handleConfirm() {
    if (!jobId) return
    setSubmitting(true)

    try {
      // Phase 18.1 #4 — atomic mark-filled via SECURITY DEFINER RPC.
      // The RPC wraps both UPDATEs (applications + jobs) in a single Postgres
      // transaction; on failure, both roll back — eliminates the orphan-hired
      // application class of incident (precedent: 2a91e3db Phase 15-02 Bug 4).
      // Migration: 026_mark_job_filled_rpc.sql.
      const { error } = await supabase.rpc('mark_job_filled', {
        p_job_id: jobId,
        p_applicant_id: selectedApplicantId ?? null, // null OK — RPC handles "Hired externally" branch
      })

      if (error) {
        reportError('mark filled: mark_job_filled rpc', error)
        toast.error('Failed to mark listing as filled. Please try again.')
        return
      }

      toast.success('Listing marked as filled')
      onFilled()
      onClose()
    } finally {
      setSubmitting(false)
    }
  }

  if (!isOpen) return null

  // A loading list, a failed list or an unmade choice would record an external hire for a job
  // the employer may have filled through TopFarms, so Confirm waits for all three.
  const needsChoice =
    loadingApplicants || loadError || (applicants.length > 0 && selectedApplicantId === undefined)

  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose()}
      title="Mark as filled"
      icon={<CheckCircle className="text-brand h-5 w-5" />}
      footer={
        <>
          <DialogClose asChild>
            <Button variant="outline" size="md" disabled={submitting}>
              Cancel
            </Button>
          </DialogClose>
          <Button
            variant="primary"
            size="md"
            onClick={handleConfirm}
            pending={submitting}
            disabled={needsChoice}
          >
            Confirm filled
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <p className="text-text-muted text-sm">
          Marking this listing as filled will remove it from active search results. This action
          cannot be undone.
        </p>

        {/* Applicants section */}
        <div>
          <p className="font-body text-text text-label mb-2 font-medium">Who did you hire?</p>

          {loadingApplicants ? (
            <SectionSkeleton rows={2} label="Loading applicants" />
          ) : loadError ? (
            <ErrorState
              message="We could not load your applicants"
              onRetry={() => setReloadKey((k) => k + 1)}
              compact
            />
          ) : applicants.length === 0 ? (
            <div className="bg-surface-2 rounded-12 p-4 text-center">
              <UserCircle className="text-text-subtle mx-auto mb-2 h-8 w-8" />
              <p className="font-body text-text-muted text-sm font-medium">
                No applicants via TopFarms
              </p>
              <p className="text-text-subtle mt-1 text-xs">
                You can still mark this position as filled if you hired externally.
              </p>
            </div>
          ) : (
            <div
              role="radiogroup"
              aria-label="Who did you hire?"
              className="max-h-48 space-y-2 overflow-y-auto"
            >
              {/* "Hired externally" option */}
              <label
                className={cn(
                  'rounded-8 flex cursor-pointer items-center gap-3 border-[1.5px] p-3 transition-colors duration-150',
                  selectedApplicantId === null
                    ? 'border-brand bg-brand-50'
                    : 'border-border hover:border-brand-hover',
                )}
              >
                <input
                  type="radio"
                  name="applicant"
                  value=""
                  checked={selectedApplicantId === null}
                  onChange={() => setSelectedApplicantId(null)}
                  className="accent-brand h-4 w-4"
                />
                <span className="font-body text-text text-sm">Hired externally</span>
              </label>

              {applicants.map((applicant) => (
                <label
                  key={applicant.id}
                  className={cn(
                    'rounded-8 flex cursor-pointer items-center gap-3 border-[1.5px] p-3 transition-colors duration-150',
                    selectedApplicantId === applicant.id
                      ? 'border-brand bg-brand-50'
                      : 'border-border hover:border-brand-hover',
                  )}
                >
                  <input
                    type="radio"
                    name="applicant"
                    value={applicant.id}
                    checked={selectedApplicantId === applicant.id}
                    onChange={() => setSelectedApplicantId(applicant.id)}
                    className="accent-brand h-4 w-4"
                  />
                  <span className="font-body text-text min-w-0 truncate text-sm">
                    {applicant.display_name} •{' '}
                    <span className="capitalize">{applicant.status}</span>
                    {applicant.match_score != null && <> • {applicant.match_score}pts</>}
                  </span>
                </label>
              ))}
            </div>
          )}
        </div>
      </div>
    </Dialog>
  )
}
