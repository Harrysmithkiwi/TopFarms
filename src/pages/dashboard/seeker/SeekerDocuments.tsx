import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { FileText, Trash2 } from 'lucide-react'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { Select } from '@/components/ui/Select'
import { ErrorState } from '@/components/ui/ErrorState'
import { Button } from '@/components/ui/Button'
import { Dialog, DialogClose } from '@/components/ui/Dialog'
import { buttonClasses } from '@/components/ui/buttonClasses'
import { supabase } from '@/lib/supabase'
import { reportError } from '@/lib/observability'
import { useAuth } from '@/hooks/useAuth'
import { DOCUMENT_TYPE_LABELS } from '@/types/domain'
import type { DocumentType, SeekerDocument } from '@/types/domain'

const TYPE_OPTIONS = (Object.keys(DOCUMENT_TYPE_LABELS) as DocumentType[]).map((value) => ({
  value,
  label: DOCUMENT_TYPE_LABELS[value],
}))

const BUCKET = 'seeker-documents'

type Status = 'loading' | 'error' | 'no-profile' | 'ready'

function formatBytes(bytes: number | null): string {
  if (bytes == null) return '—'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-NZ', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

// Same shape as a settled row, so nothing shifts on resolve. Static under reduced motion.
function SkeletonRow() {
  return (
    <div className="bg-surface border-border rounded-12 border-[1.5px] p-4 motion-safe:animate-pulse">
      <div className="flex flex-wrap items-center gap-3">
        <div className="bg-surface-2 h-5 w-5 flex-shrink-0 rounded-8" />
        <div className="min-w-0 flex-1 basis-48 space-y-2">
          <div className="bg-surface-2 h-4 w-2/3 rounded-8" />
          <div className="bg-surface-2 h-3.5 w-1/3 rounded-8" />
        </div>
        <div className="bg-surface-2 h-11 w-full rounded-8 sm:w-[200px]" />
        <div className="bg-surface-2 h-11 w-11 rounded-8" />
      </div>
    </div>
  )
}

export function SeekerDocuments() {
  const { session } = useAuth()
  const userId = session?.user?.id
  const [status, setStatus] = useState<Status>('loading')
  const [docs, setDocs] = useState<SeekerDocument[]>([])
  const [reloadNonce, setReloadNonce] = useState(0)
  // The doc stays set while the dialog animates closed, so its text does not blank out.
  const [confirmDoc, setConfirmDoc] = useState<SeekerDocument | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)

  // The profile-id lookup is done here, not through useSeekerProfileId: that hook returns
  // null for pending, failed AND no-row alike, so a failed lookup used to read as "no
  // profile" and tell an onboarded seeker to onboard (W4-docs-02). Here the three stay
  // distinct: error → ErrorState with retry; no row → the onboarding CTA at once.
  useEffect(() => {
    if (!userId) return // session still resolving: stay in loading
    let cancelled = false
    async function load() {
      const { data: profile, error: lookupError } = await supabase
        .from('seeker_profiles')
        .select('id')
        .eq('user_id', userId)
        .maybeSingle()
      if (cancelled) return
      if (lookupError) {
        reportError('seeker documents: profile lookup', lookupError)
        setStatus('error')
        return
      }
      if (!profile) {
        setStatus('no-profile')
        return
      }
      const { data, error } = await supabase
        .from('seeker_documents')
        .select('*')
        .eq('seeker_id', profile.id)
        .order('uploaded_at', { ascending: false })
      if (cancelled) return
      if (error) {
        reportError('seeker documents: load', error)
        setStatus('error')
        return
      }
      setDocs((data ?? []) as SeekerDocument[])
      setStatus('ready')
    }
    load()
    return () => {
      cancelled = true
    }
  }, [userId, reloadNonce])

  function retry() {
    // Re-enter loading before refetching so the empty state never flashes.
    setStatus('loading')
    setReloadNonce((n) => n + 1)
  }

  async function handleTypeChange(docId: string, newType: DocumentType) {
    const before = docs
    setDocs((prev) => prev.map((d) => (d.id === docId ? { ...d, document_type: newType } : d)))
    const { error } = await supabase
      .from('seeker_documents')
      .update({ document_type: newType })
      .eq('id', docId)
    if (error) {
      setDocs(before)
      reportError('seeker documents: type update', error)
      toast.error('Could not update the document type. Try again.')
      return
    }
    toast.success('Document type updated')
  }

  async function handleDelete(doc: SeekerDocument) {
    setConfirmOpen(false)
    const before = docs
    setDocs((prev) => prev.filter((d) => d.id !== doc.id))
    // Row delete first — if it succeeds, user sees the row vanish; storage
    // cleanup is best-effort. Same orphan-cleanup philosophy as
    // DocumentUploader's post-insert rollback path.
    const { error: rowError } = await supabase.from('seeker_documents').delete().eq('id', doc.id)
    if (rowError) {
      setDocs(before)
      reportError('seeker documents: row delete', rowError)
      toast.error('Could not delete the document. Try again.')
      return
    }
    try {
      await supabase.storage.from(BUCKET).remove([doc.storage_path])
    } catch (cleanupErr) {
      console.warn('SeekerDocuments: orphan storage cleanup failed', cleanupErr)
    }
    toast.success('Document deleted')
  }

  const showList = status === 'ready' && docs.length > 0

  return (
    <DashboardLayout>
      <div className="max-w-3xl space-y-6">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-display text-brand-900 text-display-m font-black">
              My documents
            </h1>
            {showList && (
              <span className="font-body bg-surface-2 text-text-muted rounded-full px-2.5 py-1 text-xs font-medium">
                {docs.length}
              </span>
            )}
          </div>
          <p className="text-text-muted mt-2 text-sm">
            Manage your uploaded documents. Identity documents are kept private and are never
            shown to employers.
          </p>
        </div>

        {status === 'loading' && (
          <div role="status" className="space-y-3">
            <span className="sr-only">Loading your documents</span>
            <SkeletonRow />
            <SkeletonRow />
            <SkeletonRow />
          </div>
        )}

        {status === 'error' && (
          <ErrorState message="We could not load your documents" onRetry={retry} />
        )}

        {status === 'no-profile' && (
          <div className="bg-surface border-border rounded-12 border p-8 text-center">
            <p className="font-body text-text mb-2 text-base font-bold">
              Set up your seeker profile first
            </p>
            <p className="text-text-muted mb-5 text-sm">
              Your documents live on your profile, so finish onboarding before you add any.
            </p>
            <Link to="/onboarding/seeker" className={buttonClasses({ size: 'md' })}>
              Complete onboarding
            </Link>
          </div>
        )}

        {status === 'ready' && docs.length === 0 && (
          <div className="bg-surface border-border rounded-12 border p-8 text-center">
            <p className="font-body text-text mb-2 text-base font-bold">No documents yet</p>
            <p className="text-text-muted mb-5 text-sm">
              Add your CV, licences and certificates under Qualifications on your profile.
            </p>
            <Link to="/dashboard/seeker/profile" className={buttonClasses({ size: 'md' })}>
              Add documents
            </Link>
          </div>
        )}

        {showList && (
          <ul className="space-y-3">
            {docs.map((doc) => (
              <li
                key={doc.id}
                className="bg-surface border-border flex flex-wrap items-center gap-3 rounded-12 border-[1.5px] p-4"
              >
                <FileText aria-hidden="true" className="text-brand-hover h-5 w-5 flex-shrink-0" />
                <div className="min-w-0 flex-1 basis-48">
                  <p className="font-body text-text truncate text-[15px] font-bold" title={doc.filename}>
                    {doc.filename}
                  </p>
                  <p className="font-body text-text-muted text-sm">
                    {formatBytes(doc.file_size_bytes)} · Uploaded {formatDate(doc.uploaded_at)}
                  </p>
                </div>
                <div className="flex w-full items-center gap-2 sm:w-auto">
                  <div className="min-w-0 flex-1 sm:w-[200px] sm:flex-none">
                    <Select
                      options={TYPE_OPTIONS}
                      value={doc.document_type}
                      ariaLabel={`Document type for ${doc.filename}`}
                      onValueChange={(val) => handleTypeChange(doc.id, val as DocumentType)}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDoc(doc)
                      setConfirmOpen(true)
                    }}
                    className="text-text-muted hover:text-danger focus-visible:outline-brand flex h-11 w-11 flex-shrink-0 cursor-pointer items-center justify-center rounded-8 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
                    aria-label={`Delete ${doc.filename}`}
                  >
                    <Trash2 aria-hidden="true" className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Dialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        tone="destructive"
        size="sm"
        title="Delete this document?"
        description={
          confirmDoc ? `${confirmDoc.filename} will be removed. This cannot be undone.` : undefined
        }
        footer={
          <>
            <DialogClose asChild>
              <Button variant="outline" size="md">
                Cancel
              </Button>
            </DialogClose>
            <Button
              variant="primary"
              size="md"
              onClick={() => confirmDoc && handleDelete(confirmDoc)}
              className="bg-danger hover:bg-danger/90 border-danger"
            >
              Delete
            </Button>
          </>
        }
      />
    </DashboardLayout>
  )
}
