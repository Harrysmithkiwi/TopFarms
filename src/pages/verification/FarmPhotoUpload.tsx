import { useState, useEffect } from 'react'
import { Link } from 'react-router'
import { ArrowLeft, Check } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { reportError } from '@/lib/observability'
import { useAuth } from '@/hooks/useAuth'
import { useVerifications } from '@/hooks/useVerifications'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { Card } from '@/components/ui/Card'
import { FileDropzone } from '@/components/ui/FileDropzone'
import { Shimmer } from '@/components/ui/Skeleton'
import type { StorageError } from '@supabase/storage-js'
import { ErrorState } from '@/components/ui/ErrorState'
import { NoFarmProfile, VerificationSkeleton } from './EmployerVerification'

interface StorageObject {
  name: string
  updated_at?: string | null
  created_at?: string | null
  last_accessed_at?: string | null
  metadata?: Record<string, unknown> | null
}

const PAGE_H1 = 'font-display text-brand-900 text-display-m font-black'
const BACK_LINK =
  'font-body text-text-muted hover:text-text inline-flex min-h-11 items-center gap-1.5 rounded-8 text-sm transition-colors duration-150 focus-visible:outline-brand focus-visible:outline-2 focus-visible:outline-offset-2'

/**
 * Farm photo upload for employer verification: JPG, PNG or WEBP up to 10MB, into the public
 * 'employer-photos' bucket. Each upload is recorded by employer_record_farm_photo (farm
 * photos self-verify by operator decision, 2026-08-17). The gallery lists the bucket path.
 */
export function FarmPhotoUpload() {
  const { session } = useAuth()
  const userId = session?.user?.id
  const [employerId, setEmployerId] = useState<string | null>(null)
  const [loadingProfile, setLoadingProfile] = useState(true)
  // Phase 5.6: a failed profile fetch left employerId null, which rendered the upload form
  // but silently blocked every upload. A dead UI, not an error.
  const [profileError, setProfileError] = useState(false)
  const [reloadNonce, setReloadNonce] = useState(0)
  const [photos, setPhotos] = useState<string[]>([])
  const [loadingPhotos, setLoadingPhotos] = useState(false)
  const [photosError, setPhotosError] = useState(false)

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
          reportError('farm photo upload: load employer profile', error)
          setProfileError(true)
        } else {
          setEmployerId(data?.id ?? null)
        }
        setLoadingProfile(false)
      })
  }, [userId, reloadNonce])

  // Load existing photos from storage.
  //
  // Audit F-25: `reloadNonce` was missing from the dependency list, so Retry cleared the
  // error and refetched NOTHING, leaving an empty panel.
  useEffect(() => {
    if (!session?.user?.id) return

    const uid = session.user.id
    setLoadingPhotos(true)
    setPhotosError(false)

    supabase.storage
      .from('employer-photos')
      // ponytail: storage.list defaults to 100 objects, so photo 101 silently vanished
      // (W5-verification-photos-02). 1000 is far past any farm; paginate if one gets there.
      .list(`${uid}/farm`, { limit: 1000, sortBy: { column: 'created_at', order: 'desc' } })
      .then(({ data, error }: { data: StorageObject[] | null; error: StorageError | null }) => {
        if (error || !data) {
          reportError('farm photo upload: list photos', error)
          setPhotosError(true)
          setLoadingPhotos(false)
          return
        }

        const urls = data
          .filter((file) => file.name !== '.emptyFolderPlaceholder')
          .map((file) => {
            const { data: urlData } = supabase.storage
              .from('employer-photos')
              .getPublicUrl(`${uid}/farm/${file.name}`)
            return urlData.publicUrl
          })

        setPhotos(urls)
        setLoadingPhotos(false)
      })
  }, [session?.user?.id, reloadNonce])

  // FileDropzone awaits this and shows a throw inline beside the zone.
  async function handleUploadComplete(url: string) {
    // Audit F-11: the browser cannot write `status`/`verified_at` (073 revoked both). Farm
    // photos stay SELF-verifying by operator decision (2026-08-17): a "here's my place"
    // signal, not an identity claim; the identity rung stays admin-reviewed. The RPC scopes
    // the write to the caller's own employer row via auth.uid().
    const { error } = await supabase.rpc('employer_record_farm_photo', { p_url: url })

    if (error) {
      reportError('farm photo upload: record verification', error)
      throw error
    }

    // Only after the record exists (W5-verification-photos-01: it used to appear first and
    // stay visible while the record failed).
    setPhotos((prev) => [url, ...prev])
    await refresh()
  }

  const photosVerified = verifications.find((v) => v.method === 'farm_photo')?.status === 'verified'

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
          <h1 className={PAGE_H1}>Farm photos</h1>
          <p className="font-body text-text-muted mt-2 text-base">
            Workers want to see the shed, the paddocks, the gear and where they would live. Photos
            from your phone are fine.
          </p>
        </div>

        {!employerId || !userId ? (
          <NoFarmProfile />
        ) : (
          <>
            <Card className="space-y-4 p-6">
              <h2 className="font-body text-text text-base font-bold">Add a photo</h2>
              <FileDropzone
                bucket="employer-photos"
                path={`${userId}/farm`}
                accept={{ 'image/*': ['.png', '.jpg', '.jpeg', '.webp'] }}
                maxSize={10 * 1024 * 1024}
                label="Drag and drop a farm photo here"
                resetOnComplete
                onUploadComplete={handleUploadComplete}
              />
            </Card>

            {photosError ? (
              <ErrorState
                message="We could not load your photos"
                // Bump the nonce: clearing the flag alone leaves the panel blank (F-25).
                onRetry={() => setReloadNonce((n) => n + 1)}
                compact
              />
            ) : (
              <Card className="p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-body text-text text-base font-bold">
                    Your photos{!loadingPhotos && photos.length > 0 && ` (${photos.length})`}
                  </h2>
                  {photosVerified && (
                    <span className="font-body text-success-text-on-bg bg-brand-50 flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-medium">
                      <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />
                      Verified
                    </span>
                  )}
                </div>

                {loadingPhotos ? (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <span role="status" className="sr-only">
                      Loading your farm photos
                    </span>
                    {Array.from({ length: 3 }).map((_, i) => (
                      <Shimmer key={i} className="aspect-square w-full" />
                    ))}
                  </div>
                ) : photos.length > 0 ? (
                  <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {photos.map((url, index) => (
                      <li key={url}>
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Farm photo ${index + 1} of ${photos.length}, opens in a new tab`}
                          className="bg-surface-2 focus-visible:outline-brand rounded-8 block aspect-square overflow-hidden transition-opacity duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2"
                        >
                          <img
                            src={url}
                            alt=""
                            width={240}
                            height={240}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover"
                          />
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : (
                  // Reachable now: the card used to render only while loading or with photos.
                  <p className="font-body text-text-muted bg-surface-2 rounded-8 px-4 py-8 text-center text-sm">
                    No photos yet. Your first one shows up here.
                  </p>
                )}
              </Card>
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  )
}
