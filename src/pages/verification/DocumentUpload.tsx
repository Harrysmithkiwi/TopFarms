import { useState, useEffect } from 'react'
import { Link } from 'react-router'
import { ArrowLeft, Check, Clock, X } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { reportError } from '@/lib/observability'
import { useAuth } from '@/hooks/useAuth'
import { useVerifications } from '@/hooks/useVerifications'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { Card } from '@/components/ui/Card'
import { FileDropzone } from '@/components/ui/FileDropzone'
import { ErrorState } from '@/components/ui/ErrorState'
import { NoFarmProfile, VerificationSkeleton } from './EmployerVerification'

const PAGE_H1 = 'font-display text-brand-900 text-display-m font-black'
const BACK_LINK =
  'font-body text-text-muted hover:text-text inline-flex min-h-11 items-center gap-1.5 rounded-8 text-sm transition-colors duration-150 focus-visible:outline-brand focus-visible:outline-2 focus-visible:outline-offset-2'

/**
 * Business document upload for employer verification: images and PDFs up to 10MB.
 *
 * On upload: employer_submit_verification(method='document'). Status stays at the column
 * default ('pending') until an admin approves it in the /admin/documents queue.
 *
 * The employer cannot read `document_url` back (067 column grants), so this page shows the
 * review STATUS of their latest document, never a link to it. The old "Uploaded document"
 * card read that column, so it never rendered (W5-verification-documents-05, -09).
 */
export function DocumentUpload() {
  const { session } = useAuth()
  const userId = session?.user?.id
  const [employerId, setEmployerId] = useState<string | null>(null)
  const [loadingProfile, setLoadingProfile] = useState(true)
  // Phase 5.6: a failed profile fetch left employerId null, which rendered the form but
  // silently blocked every submit. A dead UI, not an error.
  const [profileError, setProfileError] = useState(false)
  const [reloadNonce, setReloadNonce] = useState(0)

  const { verifications, refresh } = useVerifications(employerId)

  useEffect(() => {
    if (!userId) return

    supabase
      .from('employer_profiles')
      .select('id')
      .eq('user_id', userId)
      .single()
      .then(({ data, error }) => {
        if (error && error.code !== 'PGRST116') {
          reportError('document upload: load employer profile', error)
          setProfileError(true)
        } else {
          setEmployerId(data?.id ?? null)
        }
        setLoadingProfile(false)
      })
  }, [userId, reloadNonce])

  // FileDropzone awaits this and shows a throw inline beside the zone, so a failed record is
  // reported where the employer is looking, not in a toast that says the upload half-worked.
  async function handleUploadComplete(url: string) {
    // Phase 3 Task 3.2 (audit P0-9): the browser must NOT set status. Uploading a file is a
    // SUBMISSION, not a verification; an admin decides.
    //
    // Audit F-11 (reopened 2026-08-17, migration 086): the upsert form was denied at plan time
    // (42501 on the first upload, with the file already in storage). The definer RPC
    // hard-codes status='pending', so the review step is intact.
    //
    // Store the storage key, not the URL. FileDropzone hands back getPublicUrl(), but
    // `employer-documents` is a private bucket, so that URL never resolves, and
    // get-applicant-document-url only strips a leading "employer-documents/" before
    // createSignedUrl. A full https URL reached signing as a path and the admin's View failed.
    const { error } = await supabase.rpc('employer_submit_verification', {
      p_method: 'document',
      p_document_url: toStorageKey(url),
    })

    if (error) {
      reportError('document upload: record submission', error)
      throw error
    }

    await refresh()
  }

  const status = verifications.find((v) => v.method === 'document')?.status

  if (profileError) {
    return (
      <DashboardLayout>
        <ErrorState
          message="We could not load your farm profile"
          onRetry={() => {
            setProfileError(false)
            setLoadingProfile(true)
            setReloadNonce((n) => n + 1)
          }}
        />
      </DashboardLayout>
    )
  }

  // No session means no fetch will ever run; without the userId guard this never ends.
  if (userId && loadingProfile) {
    return (
      <DashboardLayout>
        <div className="max-w-2xl">
          <VerificationSkeleton cards={1} />
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="max-w-2xl space-y-6">
        <Link to="/dashboard/employer/verification" className={BACK_LINK}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to verification
        </Link>

        <div>
          <h1 className={PAGE_H1}>Business documents</h1>
          <p className="font-body text-text-muted mt-2 text-base">
            A business registration certificate, farm lease, ownership deed or resource consent. Our
            team reviews it, and once it is approved it counts towards your badge.
          </p>
        </div>

        {!employerId || !userId ? (
          <NoFarmProfile />
        ) : (
          <Card className="space-y-4 p-6">
            <h2 className="font-body text-text text-base font-bold">Upload a document</h2>

            {status === 'pending' && (
              <p className="font-body bg-warn-bg text-warn-text-on-bg rounded-8 flex items-start gap-2 p-3 text-sm">
                <Clock className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden="true" />
                Your document is with our team. Uploading another replaces it.
              </p>
            )}
            {status === 'verified' && (
              <p className="font-body bg-brand-50 text-success-text-on-bg rounded-8 flex items-start gap-2 p-3 text-sm">
                <Check className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden="true" />
                Your business documents are approved. Uploading another sends it back for review.
              </p>
            )}
            {status === 'rejected' && (
              <p className="font-body bg-danger-bg text-danger-text-on-bg rounded-8 flex items-start gap-2 p-3 text-sm">
                <X className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden="true" />
                We could not accept your last document. Upload a clearer copy or a different one.
              </p>
            )}

            <FileDropzone
              bucket="employer-documents"
              path={`${userId}/documents`}
              accept={{
                'image/*': ['.png', '.jpg', '.jpeg'],
                'application/pdf': ['.pdf'],
              }}
              maxSize={10 * 1024 * 1024}
              label="Drag and drop your document here"
              onUploadComplete={handleUploadComplete}
            />
          </Card>
        )}
      </div>
    </DashboardLayout>
  )
}

/** "https://…/object/public/employer-documents/<path>" → "employer-documents/<path>". */
// eslint-disable-next-line react-refresh/only-export-components -- pure helper, exported for its test
export function toStorageKey(url: string): string {
  const i = url.indexOf('/employer-documents/')
  return i === -1 ? url : url.slice(i + 1)
}
