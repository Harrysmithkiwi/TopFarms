import { useState, useCallback, useId, useRef, type KeyboardEvent } from 'react'
import { CheckCircle2, XCircle, RotateCcw, Eye } from 'lucide-react'
import { AdminTable } from '@/components/admin/AdminTable'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { Tag } from '@/components/ui/Tag'
import { Button } from '@/components/ui/Button'
import { Textarea } from '@/components/ui/Textarea'
import { Dialog, DialogClose } from '@/components/ui/Dialog'
import { supabase } from '@/lib/supabase'
import { toast } from 'sonner'
import { DOCUMENT_TYPE_LABELS, type DocumentType, type SeekerDocumentStatus } from '@/types/domain'

interface DocumentRow extends Record<string, unknown> {
  document_id: string
  seeker_user_id: string
  seeker_name: string
  document_type: DocumentType
  filename: string
  uploaded_at: string
  status: SeekerDocumentStatus
  rejection_reason: string | null
}

// Phase 3 Task 3.2 — employer verification submissions, the second source on
// this page. Kept here rather than on a new page: the shell, pagination and
// approve/reject affordances are identical, and the operator's job ("review the
// evidence, decide") is the same one.
interface VerificationRow extends Record<string, unknown> {
  verification_id: string
  employer_id: string
  farm_name: string | null
  region: string | null
  method: string
  status: string
  nzbn_number: string | null
  document_url: string | null
  created_at: string
  reviewed_at: string | null
  verified_at: string | null
  rejection_reason: string | null
  // D4 Stage 1 (migration 101). The NZBN was already on this screen; the claim it should be
  // checked against lived on a different one, so nobody could do the check where the number was.
  inz_accredited: boolean
  inz_accreditation_expires: string | null
  inz_accredited_verified_at: string | null
  // Read back out of admin_audit_log, so a REFUSAL is visible too. Without it,
  // inz_accredited=false + verified_at=null is byte-identical to an employer who never claimed
  // anything, and the admin loses the fact that they looked.
  inz_register_checked_at: string | null
  inz_register_confirmed: boolean | null
}

const STATUS_DISPLAY: Record<
  SeekerDocumentStatus,
  { label: string; variant: 'warn' | 'green' | 'red' | 'blue' }
> = {
  pending: { label: 'Pending', variant: 'warn' },
  approved: { label: 'Approved', variant: 'green' },
  rejected: { label: 'Rejected', variant: 'red' },
  needs_resubmission: { label: 'Needs resubmission', variant: 'blue' },
}

const formatNzDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-NZ', { day: '2-digit', month: 'short', year: 'numeric' })

// employer_verifications.method CHECK (migration 005). Unknown values fall back to words.
const METHOD_LABELS: Record<string, string> = {
  email: 'Email',
  phone: 'Phone',
  nzbn: 'NZBN',
  document: 'Document',
  farm_photo: 'Farm photo',
}
const methodLabel = (m: string) => METHOD_LABELS[m] ?? m.replace(/_/g, ' ')

const SOURCES = [
  ['seeker', 'Seeker documents'],
  ['employer', 'Employer verification'],
] as const
type Source = (typeof SOURCES)[number][0]

/** What the reject dialog is rejecting. One dialog serves both queues. */
type Rejecting =
  | { kind: 'document'; row: DocumentRow }
  | { kind: 'verification'; row: VerificationRow }
  | null

const VERIFICATION_STATUS_DISPLAY: Record<
  string,
  { label: string; variant: 'warn' | 'green' | 'red' | 'grey' }
> = {
  pending: { label: 'Pending', variant: 'warn' },
  verified: { label: 'Verified', variant: 'green' },
  rejected: { label: 'Rejected', variant: 'red' },
}

/**
 * Phase 21 Track B — admin doc verification queue at /admin/documents.
 *
 * Composes <AdminTable rpc="admin_list_document_queue"> for the paginated table.
 * Each row exposes Approve / Reject (with reason) / Request More Info actions
 * that call the matching SECURITY DEFINER RPCs from migration 033, then invoke
 * send-document-status-email best-effort (failure doesn't roll back the action).
 *
 * Uses the Phase 20-05 `as never` workaround for Studio-applied admin_* RPCs
 * not in the supabase-js generated function-name union.
 *
 * Best-effort email contract (per plan 21-06 + 21-07):
 *   1. RPC dispatch FIRST → audit log writes atomically in the RPC body.
 *   2. ON RPC SUCCESS: invoke send-document-status-email.
 *   3. ON INVOKE FAILURE: toast.warning + continue. RPC has already committed;
 *      we don't roll back. Operator can manually retry email via Resend if
 *      needed (Phase 15 MAIL-02 CLAUDE.md §7 precedent).
 *
 * Why no rowKey conflict: AdminTable's <tr key={row.id ?? row.user_id ?? idx}> —
 * DocumentRow has neither `id` nor `user_id`, so it falls through to idx. That's
 * fine for ≤25 rows per page (no reordering across renders within a page).
 */
export function AdminDocumentsQueue() {
  // The row being rejected, its draft reason, and whether an empty submit was tried. The
  // reason lives in a dialog, not a table cell (W6-documents-03/04): a destructive confirm
  // gets the destructive surface, and a form in a cell forced the column to 280px.
  const [rejecting, setRejecting] = useState<Rejecting>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [reasonError, setReasonError] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)

  // Forces AdminTable to refetch after a mutation. AdminTable doesn't expose a
  // refetch handle, so we remount via key. Cheap at <=25 rows; matches the
  // refresh pattern used in EmployerList.tsx ProfileDrawer's onActiveChanged
  // (page-level state forces child rerender) but adapted for a stateless table.
  const [refreshKey, setRefreshKey] = useState(0)
  const bumpRefresh = useCallback(() => setRefreshKey((k) => k + 1), [])

  // Which queue is on screen. Seeker documents first — it is the higher-volume
  // one and the pre-existing behaviour of this route.
  const [source, setSource] = useState<Source>('seeker')
  const tabsId = useId()
  const tabRefs = useRef<Record<Source, HTMLButtonElement | null>>({ seeker: null, employer: null })

  function selectSource(next: Source) {
    setSource(next)
    closeReject()
  }

  // W6-documents-02: the ARIA tabs pattern — arrows move and select, Home/End jump, and
  // only the selected tab is in the tab order.
  function onTabKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    const keys = SOURCES.map(([k]) => k)
    const i = keys.indexOf(source)
    const next =
      e.key === 'ArrowRight'
        ? keys[(i + 1) % keys.length]
        : e.key === 'ArrowLeft'
          ? keys[(i - 1 + keys.length) % keys.length]
          : e.key === 'Home'
            ? keys[0]
            : e.key === 'End'
              ? keys[keys.length - 1]
              : null
    if (!next) return
    e.preventDefault()
    selectSource(next)
    tabRefs.current[next]?.focus()
  }

  function openReject(next: NonNullable<Rejecting>) {
    setRejecting(next)
    setRejectReason('')
    setReasonError(false)
  }

  function closeReject() {
    setRejecting(null)
    setRejectReason('')
    setReasonError(false)
  }

  /**
   * Open a document via get-applicant-document-url. The Edge Function writes an
   * admin_audit_log row BEFORE it mints the signed URL (migration 073), so
   * viewing is an audited event and this client cannot opt out of being logged.
   * Accepts either a seeker document or an employer verification.
   */
  async function openDocument(target: { document_id: string } | { verification_id: string }) {
    // W6-documents-01: open the tab inside the click, before any await, or Safari and popup
    // blockers drop it silently. It is pointed at the signed URL once that is minted, and
    // closed if minting fails. No 'noopener' here: with it window.open returns null and the
    // tab cannot be steered; the opener is cut by hand instead.
    const win = window.open('', '_blank')
    if (win) win.opener = null
    const fail = (message: string) => {
      win?.close()
      toast.error(message)
    }
    try {
      const { data, error } = await supabase.functions.invoke('get-applicant-document-url', {
        body: target,
      })
      if (error || !data?.url) {
        fail(error?.message || 'Could not open the document')
        return
      }
      if (win) win.location.href = data.url as string
      else window.open(data.url as string, '_blank', 'noopener,noreferrer')
    } catch (e) {
      console.error('[AdminDocumentsQueue] document open failed', e)
      fail('Could not open the document')
    }
  }

  /**
   * The register, which the admin opens themselves.
   *
   * There is no deep link and no inline result, and neither is an oversight. INZ's terms of use
   * forbid "scraping… automation, or any similar data gathering, extraction or monitoring
   * method" and require access "via standard web browsers only" — so the endpoint the search box
   * calls is off limits to us, and a proxy would be building around a prohibition. The page also
   * ignores every query-string form tried (?query=, ?keyword=, ?search=, ?q=), sends no
   * Access-Control-Allow-Origin, and sets X-Frame-Options: SAMEORIGIN. Evidence and method:
   * docs/immigration/06-inz-register-verification.md.
   *
   * A plain hyperlink IS explicitly permitted by the same terms, provided it does not imply INZ
   * endorses us. So: a link, and the NZBN rendered beside it for the admin to paste.
   */
  const INZ_REGISTER_URL =
    'https://www.immigration.govt.nz/work/requirements-for-work-visas/approved-employers/accredited-employer-list/'

  /**
   * Record what the register said. Admin-gated and audit-logged in the RPC body (migration 101).
   *
   * "Does not confirm" is not a punishment and the RPC is built that way: it clears the
   * accreditation claim and nothing else. The employer's stated expiry survives — it is what the
   * follow-up conversation is about — and their job listings are untouched. The likeliest reasons
   * for a miss are that the employer opted out of publication (INZ's own page says some do) or
   * that one of thirteen hand-typed digits is wrong, and the register returns the identical
   * HTTP 400 either way. The harm was the claim, so the claim is what goes.
   */
  async function handleRegisterCheck(row: VerificationRow, confirms: boolean) {
    setBusyId(row.verification_id)
    try {
      const { error } = await supabase.rpc(
        'admin_record_inz_register_check' as never,
        { p_employer_id: row.employer_id, p_confirms: confirms } as never,
      )
      if (error) {
        toast.error(error.message || 'Could not record the register check')
        return
      }
      toast.success(
        confirms
          ? 'Recorded: the register confirms this accreditation'
          : 'Recorded: not confirmed — the accreditation claim has been cleared',
      )
      bumpRefresh()
    } finally {
      setBusyId(null)
    }
  }

  async function handleApproveVerification(row: VerificationRow) {
    setBusyId(row.verification_id)
    try {
      const { error } = await supabase.rpc(
        'admin_approve_verification' as never,
        { p_verification_id: row.verification_id } as never,
      )
      if (error) {
        toast.error(error.message || 'Approve failed')
        return
      }
      toast.success('Employer verified')
      bumpRefresh()
    } finally {
      setBusyId(null)
    }
  }

  async function handleRejectVerification(row: VerificationRow) {
    const reason = rejectReason.trim()
    if (!reason) {
      setReasonError(true)
      return
    }
    setBusyId(row.verification_id)
    try {
      const { error } = await supabase.rpc(
        'admin_reject_verification' as never,
        { p_verification_id: row.verification_id, p_reason: reason } as never,
      )
      if (error) {
        toast.error(error.message || 'Reject failed')
        return
      }
      toast.success('Verification rejected')
      closeReject()
      bumpRefresh()
    } finally {
      setBusyId(null)
    }
  }

  async function notifyEmail(
    documentId: string,
    action: 'approved' | 'rejected' | 'needs_resubmission',
    reason?: string,
  ) {
    try {
      const { error } = await supabase.functions.invoke('send-document-status-email', {
        body: {
          document_id: documentId,
          action,
          ...(reason ? { rejection_reason: reason } : {}),
        },
      })
      if (error) {
        console.warn('[AdminDocumentsQueue] email send failed', error)
        toast.warning('Email notification failed — action succeeded.')
      }
    } catch (e) {
      console.warn('[AdminDocumentsQueue] email invoke threw', e)
      toast.warning('Email notification failed — action succeeded.')
    }
  }

  async function handleApprove(row: DocumentRow) {
    setBusyId(row.document_id)
    try {
      const { error } = await supabase.rpc(
        'admin_approve_document' as never,
        { p_document_id: row.document_id } as never,
      )
      if (error) {
        toast.error(error.message || 'Approve failed')
        return
      }
      toast.success('Document approved')
      bumpRefresh()
      await notifyEmail(row.document_id, 'approved')
    } finally {
      setBusyId(null)
    }
  }

  async function handleConfirmReject(row: DocumentRow) {
    const reason = rejectReason.trim()
    if (!reason) {
      setReasonError(true)
      return
    }
    setBusyId(row.document_id)
    try {
      const { error } = await supabase.rpc(
        'admin_reject_document' as never,
        { p_document_id: row.document_id, p_reason: reason } as never,
      )
      if (error) {
        toast.error(error.message || 'Reject failed')
        return
      }
      toast.success('Document rejected')
      closeReject()
      bumpRefresh()
      await notifyEmail(row.document_id, 'rejected', reason)
    } finally {
      setBusyId(null)
    }
  }

  async function handleRequestMoreInfo(row: DocumentRow) {
    setBusyId(row.document_id)
    try {
      const { error } = await supabase.rpc(
        'admin_request_more_info' as never,
        { p_document_id: row.document_id } as never,
      )
      if (error) {
        toast.error(error.message || 'Request more info failed')
        return
      }
      toast.success('Resubmission requested')
      bumpRefresh()
      await notifyEmail(row.document_id, 'needs_resubmission')
    } finally {
      setBusyId(null)
    }
  }

  const rejectBusy =
    rejecting !== null &&
    busyId ===
      (rejecting.kind === 'document' ? rejecting.row.document_id : rejecting.row.verification_id)

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="People"
        title="Document queue"
        description="Approving grants a verification badge. Every document you open is recorded in the audit log."
      />

      {/* Source switch. Two queues, one shell — same shape of decision. */}
      <div className="border-border flex border-b" role="tablist" aria-label="Queue source">
        {SOURCES.map(([key, label]) => {
          const selected = source === key
          return (
            <button
              key={key}
              ref={(el) => {
                tabRefs.current[key] = el
              }}
              id={`${tabsId}-tab-${key}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`${tabsId}-panel`}
              tabIndex={selected ? 0 : -1}
              onClick={() => selectSource(key)}
              onKeyDown={onTabKeyDown}
              className={
                'text-label focus-visible:outline-brand rounded-t-8 -mb-px min-h-11 border-b-2 px-4 font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 ' +
                (selected
                  ? 'text-brand border-brand'
                  : 'text-text-muted hover:text-text border-transparent')
              }
            >
              {label}
            </button>
          )
        })}
      </div>

      <div role="tabpanel" id={`${tabsId}-panel`} aria-labelledby={`${tabsId}-tab-${source}`}>
        {source === 'employer' ? (
          <AdminTable<VerificationRow>
            key={`verifications-${refreshKey}`}
            rpc="admin_list_verification_queue"
            inCard
            searchable={false}
            emptyHeading="No verification submissions"
            emptyBody="Employer verification submissions will appear here for review."
            errorCopy="Failed to load the verification queue. Refresh the page or check your connection."
            columns={[
              { key: 'employer', label: 'Employer' },
              { key: 'method', label: 'Method' },
              { key: 'accreditation', label: 'INZ accreditation' },
              { key: 'submitted', label: 'Submitted' },
              { key: 'status', label: 'Status' },
              { key: 'actions', label: 'Actions' },
            ]}
            renderRow={(row) => {
              const status = VERIFICATION_STATUS_DISPLAY[row.status] ?? {
                label: row.status,
                variant: 'grey' as const,
              }
              const busy = busyId === row.verification_id
              return (
                <>
                  <td className="text-text px-4 py-3">
                    <div className="text-sm">{row.farm_name ?? '—'}</div>
                    <div className="text-text-muted text-label">{row.region ?? '—'}</div>
                  </td>
                  <td className="text-text px-4 py-3 text-sm">
                    {methodLabel(row.method)}
                    {row.nzbn_number && (
                      <div className="text-text-muted text-xs">NZBN {row.nzbn_number}</div>
                    )}
                  </td>
                  {/* D4 Stage 1. The claim, the register, and the two buttons, all beside the
                      NZBN that settles it — the whole point of the phase was that these three
                      facts were on three different screens. */}
                  <td className="px-4 py-3 align-top">
                    <div className="flex max-w-xs min-w-48 flex-col gap-1.5">
                      {row.inz_accredited ? (
                        <>
                          <div className="text-text text-label">
                            Claims accredited
                            {row.inz_accreditation_expires && (
                              <span className="text-text-muted">
                                {' '}
                                · expires {formatNzDate(row.inz_accreditation_expires)}
                              </span>
                            )}
                          </div>
                          {row.inz_accredited_verified_at ? (
                            <Tag variant="green">
                              Register confirmed {formatNzDate(row.inz_accredited_verified_at)}
                            </Tag>
                          ) : (
                            <span className="text-text-subtle text-xs">
                              Employer-declared — not checked yet
                            </span>
                          )}
                          <a
                            href={INZ_REGISTER_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-brand focus-visible:outline-brand rounded-8 text-xs font-bold hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
                          >
                            Search the INZ register
                            <span className="sr-only"> (opens in a new tab)</span>
                          </a>
                          <div className="flex flex-wrap gap-2 pt-0.5">
                            <Button
                              type="button"
                              variant="primary"
                              size="sm"
                              onClick={() => handleRegisterCheck(row, true)}
                              disabled={busy}
                            >
                              Register confirms
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => handleRegisterCheck(row, false)}
                              disabled={busy}
                            >
                              Does not confirm
                            </Button>
                          </div>
                        </>
                      ) : (
                        <>
                          <span className="text-text-muted text-label">
                            No accreditation claimed
                          </span>
                          {/* A refusal has no home on the profile row — inz_accredited=false with
                              no timestamp is identical to an employer who never claimed anything.
                              This comes back out of the audit log so the follow-up is not lost. */}
                          {row.inz_register_checked_at && row.inz_register_confirmed === false && (
                            <span className="text-text-subtle text-xs">
                              Cleared {formatNzDate(row.inz_register_checked_at)} — the register did
                              not confirm it. Not necessarily wrong: some employers opt out of being
                              published, and a mistyped NZBN looks the same.
                            </span>
                          )}
                        </>
                      )}
                    </div>
                  </td>
                  <td className="text-text-muted text-label px-4 py-3">
                    {formatNzDate(row.created_at)}
                  </td>
                  <td className="px-4 py-3">
                    <Tag variant={status.variant}>{status.label}</Tag>
                    {row.status === 'rejected' && row.rejection_reason && (
                      <div className="text-text-muted mt-1 text-xs">{row.rejection_reason}</div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      {row.document_url && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => openDocument({ verification_id: row.verification_id })}
                          disabled={busy}
                          aria-label="View verification document"
                        >
                          <Eye className="mr-1 h-4 w-4" aria-hidden="true" />
                          View
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={() => handleApproveVerification(row)}
                        pending={busy}
                        disabled={row.status === 'verified'}
                        aria-label="Approve verification"
                      >
                        <CheckCircle2 className="mr-1 h-4 w-4" aria-hidden="true" />
                        Approve
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => openReject({ kind: 'verification', row })}
                        disabled={busy}
                        aria-label="Reject verification"
                      >
                        <XCircle className="mr-1 h-4 w-4" aria-hidden="true" />
                        Reject
                      </Button>
                    </div>
                  </td>
                </>
              )
            }}
          />
        ) : (
          <AdminTable<DocumentRow>
            key={refreshKey}
            rpc="admin_list_document_queue"
            inCard
            searchable={false}
            emptyHeading="Queue is empty"
            emptyBody="No documents waiting for review."
            errorCopy="Failed to load the queue. Refresh the page or check your connection."
            columns={[
              { key: 'seeker', label: 'Seeker' },
              { key: 'filename', label: 'File' },
              { key: 'uploaded', label: 'Uploaded' },
              { key: 'status', label: 'Status' },
              { key: 'actions', label: 'Actions' },
            ]}
            renderRow={(row) => {
              const status = STATUS_DISPLAY[row.status]
              const busy = busyId === row.document_id
              return (
                <>
                  <td className="text-text px-4 py-3">
                    <div className="text-sm">{row.seeker_name}</div>
                    <div className="text-text-muted text-label">
                      {DOCUMENT_TYPE_LABELS[row.document_type] ?? row.document_type}
                    </div>
                  </td>
                  <td className="text-text px-4 py-3 text-sm break-all">{row.filename}</td>
                  <td className="text-text-muted text-label px-4 py-3">
                    {formatNzDate(row.uploaded_at)}
                  </td>
                  <td className="px-4 py-3">
                    <Tag variant={status.variant}>{status.label}</Tag>
                    {row.status === 'rejected' && row.rejection_reason && (
                      <div className="text-text-muted mt-1 text-xs">{row.rejection_reason}</div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      {/* The queue previously had no way to SEE the document it was
                          approving. Minting is audited server-side (migration 073). */}
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => openDocument({ document_id: row.document_id })}
                        disabled={busy}
                        aria-label="View document"
                      >
                        <Eye className="mr-1 h-4 w-4" aria-hidden="true" />
                        View
                      </Button>
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={() => handleApprove(row)}
                        pending={busy}
                        disabled={row.status === 'approved'}
                        aria-label="Approve document"
                      >
                        <CheckCircle2 className="mr-1 h-4 w-4" aria-hidden="true" />
                        Approve
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => openReject({ kind: 'document', row })}
                        disabled={busy}
                        aria-label="Reject document"
                      >
                        <XCircle className="mr-1 h-4 w-4" aria-hidden="true" />
                        Reject
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRequestMoreInfo(row)}
                        disabled={busy}
                        aria-label="Request more info"
                      >
                        <RotateCcw className="mr-1 h-4 w-4" aria-hidden="true" />
                        Request more info
                      </Button>
                    </div>
                  </td>
                </>
              )
            }}
          />
        )}
      </div>

      <Dialog
        open={rejecting !== null}
        onOpenChange={(open) => !open && !rejectBusy && closeReject()}
        tone="destructive"
        size="sm"
        title={
          rejecting?.kind === 'verification' ? 'Reject this verification?' : 'Reject this document?'
        }
        description={
          rejecting?.kind === 'document'
            ? `We email ${rejecting.row.seeker_name} your reason.`
            : undefined
        }
        footer={
          <>
            <DialogClose asChild>
              <Button type="button" variant="outline" size="md" disabled={rejectBusy}>
                Cancel
              </Button>
            </DialogClose>
            <Button
              type="button"
              variant="primary"
              size="md"
              pending={rejectBusy}
              className="bg-danger hover:bg-danger-text-on-bg"
              onClick={() => {
                if (rejecting?.kind === 'document') void handleConfirmReject(rejecting.row)
                else if (rejecting?.kind === 'verification')
                  void handleRejectVerification(rejecting.row)
              }}
            >
              Confirm reject
            </Button>
          </>
        }
      >
        <Textarea
          label="Reason"
          placeholder={
            rejecting?.kind === 'verification'
              ? 'For example: name does not match the NZBN'
              : 'For example: illegible'
          }
          value={rejectReason}
          onChange={(e) => {
            setRejectReason(e.target.value)
            if (reasonError && e.target.value.trim()) setReasonError(false)
          }}
          maxLength={500}
          rows={3}
          disabled={rejectBusy}
          required
          error={reasonError ? 'Enter a reason before rejecting.' : undefined}
        />
      </Dialog>
    </div>
  )
}
