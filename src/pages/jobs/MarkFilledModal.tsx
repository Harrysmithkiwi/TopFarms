import { useState, useEffect } from 'react'
import { Link } from 'react-router'
import { CheckCircle, UserCircle } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/Button'
import { supabase } from '@/lib/supabase'
import { reportError } from '@/lib/observability'
import { fillJob, FillJobError } from '@/lib/hire'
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

// Who the popup can record as the hire. `offered` goes through the one hire path
// (src/lib/hire.ts: invoice, then hired); `hired` was hired on the board already, so
// Confirm only fills the listing. 097 allows no other move to hired, so nobody else is
// listed: picking them used to roll back the whole fill.
const HIREABLE = new Set(['offered', 'hired'])

// get_applicants_for_job raises 42501 (not your listing) and P0002 (no such listing).
// One message for both, so the second never confirms the first exists.
const DENIED_CODES = new Set(['42501', 'P0002'])

type LoadState = 'loading' | 'ready' | 'error' | 'denied'

/**
 * Mark a listing filled. The employer names who they hired: someone at Offered (hired
 * here, with the placement invoice), someone already Hired, or someone outside TopFarms.
 * No hire-date field: mark_job_filled takes no date (W5-modals-03).
 */
export function MarkFilledModal({ jobId, isOpen, onClose, onFilled }: MarkFilledModalProps) {
  const [applicants, setApplicants] = useState<Applicant[]>([])
  // Starts loading so Confirm is never live for the frame before the list fetch begins.
  const [loadState, setLoadState] = useState<LoadState>('loading')
  // undefined = not chosen yet; null = hired outside TopFarms. Never preselected, so a
  // hire is not recorded as external by default (W5-modals-08).
  const [selectedApplicantId, setSelectedApplicantId] = useState<string | null | undefined>(
    undefined,
  )
  const [reloadKey, setReloadKey] = useState(0)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!isOpen || !jobId) return

    async function loadApplicants() {
      setLoadState('loading')
      const { data, error } = await supabase.rpc('get_applicants_for_job', { p_job_id: jobId })
      if (error) {
        if (DENIED_CODES.has((error as { code?: string }).code ?? '')) {
          setLoadState('denied')
          return
        }
        // Phase 5.6: this modal is on the placement-fee path. "No applicants" here would
        // mean the employer cannot record a hire they actually made.
        reportError('mark filled: load applicants', error)
        setApplicants([])
        setLoadState('error')
        return
      }
      setApplicants(((data as Applicant[]) ?? []).filter((a) => HIREABLE.has(a.status)))
      setLoadState('ready')
    }

    loadApplicants()
    setSelectedApplicantId(undefined)
  }, [isOpen, jobId, reloadKey])

  async function handleConfirm() {
    if (!jobId || selectedApplicantId === undefined) return
    const pick = applicants.find((a) => a.id === selectedApplicantId) ?? null
    setSubmitting(true)

    try {
      await fillJob(jobId, pick)
      toast.success(
        pick?.status === 'offered'
          ? 'Hire confirmed and listing marked as filled. The invoice is on its way to your email.'
          : 'Listing marked as filled',
      )
      onFilled()
      onClose()
    } catch (e) {
      const stage = e instanceof FillJobError ? e.stage : 'fill'
      reportError(`mark filled: ${stage}`, e instanceof FillJobError ? e.reason : e)
      if (stage === 'fill' && pick?.status === 'offered') {
        // The hire and its invoice went through; only the listing is left. Hold the pick
        // as hired so a retry fills the job without a second hire.
        setApplicants((prev) =>
          prev.map((a) => (a.id === pick.id ? { ...a, status: 'hired' } : a)),
        )
        toast.error('The hire is confirmed, but the listing is not marked filled yet. Try again.')
      } else if (stage === 'hire') {
        toast.error('Could not confirm the hire. Nothing was changed. Please try again.')
      } else {
        toast.error('Failed to mark listing as filled. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (!isOpen) return null

  // Confirm waits for a loaded list and an explicit choice: a loading, failed or unmade
  // choice would otherwise record a hire outside TopFarms by default.
  const needsChoice = loadState !== 'ready' || selectedApplicantId === undefined
  const selected = applicants.find((a) => a.id === selectedApplicantId)
  const applicantsBoard = `/dashboard/employer/jobs/${jobId}/applicants`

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
            {selected?.status === 'offered' ? 'Confirm hire and fill' : 'Confirm filled'}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <p className="text-text-muted text-sm">
          Marking this listing as filled will remove it from active search results. This action
          cannot be undone.
        </p>

        <div>
          <p className="font-body text-text text-label mb-2 font-medium">Who did you hire?</p>

          {loadState === 'loading' ? (
            <SectionSkeleton rows={2} label="Loading applicants" />
          ) : loadState === 'denied' ? (
            <div role="alert" className="bg-danger-bg rounded-8 px-3 py-2">
              <p className="font-body text-danger-text-on-bg text-label">
                We could not open this listing. It isn't one of your listings, or it no longer
                exists.
              </p>
            </div>
          ) : loadState === 'error' ? (
            <ErrorState
              message="We could not load your applicants"
              onRetry={() => setReloadKey((k) => k + 1)}
              compact
            />
          ) : (
            <div className="space-y-3">
              {applicants.length === 0 && (
                <div className="bg-surface-2 rounded-12 p-4 text-center">
                  <UserCircle className="text-text-subtle mx-auto mb-2 h-8 w-8" aria-hidden="true" />
                  <p className="font-body text-text-muted text-sm font-medium">
                    Nobody is at Offered yet
                  </p>
                  <p className="text-text-subtle mt-1 text-xs">
                    If you hired someone through TopFarms, move them to Offered on the{' '}
                    <Link
                      to={applicantsBoard}
                      className="text-brand-hover focus-visible:outline-brand rounded-8 font-medium underline focus-visible:outline-2 focus-visible:outline-offset-2"
                    >
                      applicants board
                    </Link>{' '}
                    first, then come back here.
                  </p>
                </div>
              )}

              <div
                role="radiogroup"
                aria-label="Who did you hire?"
                className="max-h-48 space-y-2 overflow-y-auto"
              >
                {applicants.map((applicant) => (
                  <OptionRow
                    key={applicant.id}
                    value={applicant.id}
                    checked={selectedApplicantId === applicant.id}
                    onSelect={() => setSelectedApplicantId(applicant.id)}
                  >
                    <span className="font-body text-text min-w-0 truncate text-sm">
                      {applicant.display_name} •{' '}
                      {applicant.status === 'hired' ? 'Hired' : 'Offered'}
                      {applicant.match_score != null && <> • {applicant.match_score}% match</>}
                    </span>
                  </OptionRow>
                ))}

                <OptionRow
                  value=""
                  checked={selectedApplicantId === null}
                  onSelect={() => setSelectedApplicantId(null)}
                >
                  <span className="font-body text-text text-sm">
                    Hired someone outside TopFarms
                  </span>
                </OptionRow>
              </div>

              {applicants.length > 0 && (
                <p className="text-text-subtle text-xs">
                  Only people at Offered or Hired are listed. To hire someone else, move them to
                  Offered on the{' '}
                  <Link
                    to={applicantsBoard}
                    className="text-brand-hover focus-visible:outline-brand rounded-8 font-medium underline focus-visible:outline-2 focus-visible:outline-offset-2"
                  >
                    applicants board
                  </Link>
                  .
                </p>
              )}
            </div>
          )}
        </div>

        {selected?.status === 'offered' && (
          <div className="bg-warn-bg border-warn rounded-12 border-[1.5px] p-4">
            <p className="font-body text-text text-label">
              Confirming hires <span className="font-bold">{selected.display_name}</span> and
              sends the placement fee invoice to your email: the fee you agreed when you
              shortlisted them, + GST.
            </p>
            <p className="text-text-muted text-label mt-1.5">Payment due within 14 days.</p>
          </div>
        )}
      </div>
    </Dialog>
  )
}

function OptionRow({
  value,
  checked,
  onSelect,
  children,
}: {
  value: string
  checked: boolean
  onSelect: () => void
  children: React.ReactNode
}) {
  return (
    <label
      className={cn(
        'rounded-8 flex cursor-pointer items-center gap-3 border-[1.5px] p-3 transition-colors duration-150',
        checked ? 'border-brand bg-brand-50' : 'border-border hover:border-brand-hover',
      )}
    >
      <input
        type="radio"
        name="applicant"
        value={value}
        checked={checked}
        onChange={onSelect}
        className="accent-brand h-4 w-4"
      />
      {children}
    </label>
  )
}
