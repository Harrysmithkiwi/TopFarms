import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { FileText, Lock } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useApplicantDocumentUrl } from '@/hooks/useApplicantDocumentUrl'
import { EMPLOYER_VISIBLE_DOCUMENT_TYPES, DOCUMENT_TYPE_LABELS } from '@/types/domain'
import type { DocumentType, SeekerDocument } from '@/types/domain'
import { cn } from '@/lib/utils'

interface ApplicantDocumentsProps {
  applicationId: string
  seekerId: string
  /** Phase 2 Option C: CV is paywalled until the placement fee is acknowledged. */
  cvUnlocked: boolean
}

// Inline rather than extracting to a util — formatBytes/formatDate already
// exist in SeekerDocuments.tsx (Phase 14-02). Sharing across components is
// post-launch hygiene, not a 14-03 scope item.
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

const SECTIONS: Array<{ type: DocumentType; title: string }> = [
  { type: 'cv', title: DOCUMENT_TYPE_LABELS.cv }, // 'CV'
  { type: 'certificate', title: 'Certificates' },
  { type: 'reference', title: 'References' },
]

/**
 * Inline Documents section for the ApplicantPanel CV tab. Lists the
 * applicant's documents grouped by type (CV / Certificates / References)
 * with a per-row "View" action that mints a fresh signed URL via the
 * get-applicant-document-url Edge Function.
 *
 * Defence-in-depth on identity exclusion (third layer alongside RLS
 * default-deny + Edge Function whitelist):
 *   - Listing query filters .in('document_type', EMPLOYER_VISIBLE_DOCUMENT_TYPES)
 *     so identity rows never reach the client payload.
 *   - The bucketing loop ALSO checks EMPLOYER_VISIBLE_DOCUMENT_TYPES.includes
 *     in case a future code change drops the query filter.
 */
export function ApplicantDocuments({ applicationId, seekerId, cvUnlocked }: ApplicantDocumentsProps) {
  const [docs, setDocs] = useState<SeekerDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [errorState, setErrorState] = useState<string | null>(null)
  const getDocumentUrl = useApplicantDocumentUrl()

  useEffect(() => {
    if (!seekerId) return
    let cancelled = false
    setLoading(true)
    setErrorState(null)
    supabase
      .from('seeker_documents')
      .select('*')
      .eq('seeker_id', seekerId)
      .in('document_type', EMPLOYER_VISIBLE_DOCUMENT_TYPES)
      .order('document_type', { ascending: true })
      .order('uploaded_at', { ascending: false })
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) {
          console.error('ApplicantDocuments: query failed', error)
          setErrorState('Failed to load documents')
          setDocs([])
        } else {
          setDocs((data ?? []) as SeekerDocument[])
        }
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [seekerId])

  async function handleView(doc: SeekerDocument) {
    try {
      const url = await getDocumentUrl(applicationId, doc.id)
      window.open(url, '_blank', 'noopener,noreferrer')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to open document'
      console.error('ApplicantDocuments: view failed', err)
      toast.error(msg)
    }
  }

  // Bucket by document_type — third defence-in-depth layer below RLS + Edge Function whitelist.
  // identity + other are declared here for `Record<DocumentType>` type completeness only;
  // they never receive pushes because the EMPLOYER_VISIBLE_DOCUMENT_TYPES.includes check
  // below excludes them (and the listing query already filters them out upstream).
  const buckets: Record<DocumentType, SeekerDocument[]> = {
    cv: [],
    certificate: [],
    reference: [],
    identity: [],
    other: [],
  }
  for (const doc of docs) {
    if (EMPLOYER_VISIBLE_DOCUMENT_TYPES.includes(doc.document_type)) {
      buckets[doc.document_type].push(doc)
    }
  }

  if (loading) {
    return (
      <div>
        <p
          className="font-body mb-2 text-[11px] font-bold tracking-wide uppercase"
          style={{ color: 'var(--color-text-subtle)' }}
        >
          Documents
        </p>
        <div role="status" className="space-y-1.5">
          <span className="sr-only">Loading documents</span>
          <div aria-hidden="true" className="bg-surface-2 h-9 animate-pulse rounded-12" />
          <div aria-hidden="true" className="bg-surface-2 h-9 animate-pulse rounded-12" />
        </div>
      </div>
    )
  }

  if (errorState) {
    return (
      <div>
        <p
          className="font-body mb-2 text-[11px] font-bold tracking-wide uppercase"
          style={{ color: 'var(--color-text-subtle)' }}
        >
          Documents
        </p>
        <p className="font-body text-[12px] italic" style={{ color: 'var(--color-danger)' }}>
          {errorState}
        </p>
      </div>
    )
  }

  const totalVisibleDocs = SECTIONS.reduce((sum, s) => sum + buckets[s.type].length, 0)

  // Phase 2 Option C: pre-acknowledgment the RLS policy hides CV rows entirely,
  // so render a locked placeholder that names what unlocks it and when.
  const lockedCvNote = !cvUnlocked && (
    <div>
      <p
        className="font-body mb-1.5 text-[12px] font-bold"
        style={{ color: 'var(--color-text-muted)' }}
      >
        {DOCUMENT_TYPE_LABELS.cv}
      </p>
      <div className="border-border bg-surface-2 flex items-center gap-3 rounded-12 border border-dashed p-2">
        <Lock className="text-text-subtle h-4 w-4 flex-shrink-0" />
        <p className="font-body text-text-subtle text-[12px]">
          The CV unlocks when you shortlist this candidate (placement fee applies). Their
          profile, match breakdown and AI summary are available now.
        </p>
      </div>
    </div>
  )

  if (totalVisibleDocs === 0) {
    return (
      <div>
        <p
          className="font-body mb-2 text-[11px] font-bold tracking-wide uppercase"
          style={{ color: 'var(--color-text-subtle)' }}
        >
          Documents
        </p>
        {lockedCvNote || (
          <p className="font-body text-[12px] italic" style={{ color: 'var(--color-text-muted)' }}>
            No documents uploaded by this applicant
          </p>
        )}
      </div>
    )
  }

  return (
    <div>
      <p
        className="font-body mb-2 text-[11px] font-bold tracking-wide uppercase"
        style={{ color: 'var(--color-text-subtle)' }}
      >
        Documents
      </p>
      <div className="space-y-3">
        {lockedCvNote}
        {SECTIONS.map(({ type, title }) => {
          const sectionDocs = buckets[type]
          if (sectionDocs.length === 0) return null
          return (
            <div key={type}>
              <p
                className="font-body mb-1.5 text-[12px] font-bold"
                style={{ color: 'var(--color-text-muted)' }}
              >
                {title}
              </p>
              <ul className="space-y-1.5">
                {sectionDocs.map((doc) => (
                  <li
                    key={doc.id}
                    className="border-border bg-surface flex items-center gap-3 rounded-12 border p-2"
                  >
                    <FileText className="text-brand-hover h-4 w-4 flex-shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="font-body text-text truncate text-[13px]">{doc.filename}</p>
                      <p className="font-body text-text-subtle text-[11px]">
                        {formatBytes(doc.file_size_bytes)} · Uploaded {formatDate(doc.uploaded_at)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleView(doc)}
                      className={cn(
                        'font-body flex-shrink-0 text-[12px] font-bold',
                        'text-brand-hover hover:underline',
                      )}
                    >
                      View
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </div>
    </div>
  )
}
