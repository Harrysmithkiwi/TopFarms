import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { CheckCircle } from 'lucide-react'
import { buttonClasses } from '@/components/ui/buttonClasses'
import { FARM_TYPE_OPTIONS, labelFrom } from '@/types/domain'
import { cn } from '@/lib/utils'

interface Step8CompleteProps {
  profileData?: {
    farm_name?: string
    region?: string
    farm_types?: string[]
    accommodation_available?: boolean
    about_farm?: string
  }
  // ONBOARD-EMP-CTA-01: fires once on mount to flip
  // employer_profiles.onboarding_complete=true via the parent's
  // handleStepComplete(payload, 7) path. Without this, the user reaches the
  // completion screen but the DB flag stays false, and PostJob.tsx's gate
  // ('Complete your farm profile first') traps them in a soft loop.
  onComplete?: () => void
}

// Each label is true whether or not the item is ticked, and an honest "No" is an answer:
// accommodation_available === false ticks (W3-employer-onboarding-04).
const CHECKLIST_ITEMS = [
  { label: 'Farm details', key: 'farm_name' },
  { label: 'Accommodation answered', key: 'accommodation_available' },
  { label: 'About your farm', key: 'about_farm' },
] as const

type Profile = NonNullable<Step8CompleteProps['profileData']>

function isAnswered(profile: Profile | undefined, key: keyof Profile): boolean {
  const v = profile?.[key]
  return v !== undefined && v !== null && v !== ''
}

export function Step8Complete({ profileData, onComplete }: Step8CompleteProps) {

  // ONBOARD-EMP-CTA-01 finalize. Ref guard prevents double-fire under React
  // StrictMode dev re-mount + any future re-render of the parent that would
  // remount this subtree.
  const finalizedRef = useRef(false)
  useEffect(() => {
    if (finalizedRef.current) return
    finalizedRef.current = true
    onComplete?.()
  }, [onComplete])

  const allAnswered = CHECKLIST_ITEMS.every((item) => isAnswered(profileData, item.key))

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      {/* Left column: success, checklist, CTAs */}
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <div className="bg-brand-50 flex h-12 w-12 shrink-0 items-center justify-center rounded-full">
            <CheckCircle className="text-brand h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-brand-900 text-2xl font-bold">
              {allAnswered ? 'Your farm profile is complete' : 'Your farm profile is ready'}
            </h2>
            <p className="font-body text-text-muted mt-1 text-base">
              {allAnswered
                ? 'You can post a job now and get matched with workers.'
                : 'You can post a job now. Fill in the rest any time with Edit profile.'}
            </p>
          </div>
        </div>

        <ul className="space-y-3">
          {CHECKLIST_ITEMS.map((item) => {
            const done = isAnswered(profileData, item.key)
            return (
              <li key={item.key} className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className={cn(
                    'flex h-5 w-5 shrink-0 items-center justify-center rounded-full',
                    done ? 'bg-brand-hover' : 'border-border-strong border-[1.5px]',
                  )}
                >
                  {done && (
                    <svg
                      className="text-text-on-brand h-3 w-3"
                      viewBox="0 0 12 12"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                    >
                      <path d="M2 6l3 3 5-5" />
                    </svg>
                  )}
                </span>
                <span className={cn('font-body text-sm', done ? 'text-text' : 'text-text-muted')}>
                  {item.label}
                  <span className="sr-only">{done ? ', done' : ', not done yet'}</span>
                </span>
              </li>
            )
          })}
        </ul>

        <div className="space-y-3">
          <Link to="/jobs/new" className={buttonClasses({ size: 'lg', className: 'w-full' })}>
            Post a job
          </Link>
          <Link
            to="/dashboard/employer"
            className={buttonClasses({ variant: 'outline', size: 'lg', className: 'w-full' })}
          >
            Go to dashboard
          </Link>
          <Link
            to="/onboarding/employer"
            className="font-body text-brand-hover focus-visible:outline-brand mx-auto flex min-h-11 w-fit items-center text-sm underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Edit profile
          </Link>
        </div>
      </div>

      {/* Right column: mini farm profile preview */}
      <div className="hidden md:block">
        <div className="border-border bg-surface overflow-hidden rounded-12 border">
          <div className="bg-brand-900 flex min-h-16 items-end px-4 pt-3 pb-2">
            <p className="font-body line-clamp-2 text-base font-bold break-words text-white">
              {profileData?.farm_name || 'Your farm'}
            </p>
          </div>
          <div className="space-y-3 p-4">
            <p className="font-body text-text-subtle text-[12px]">
              {profileData?.region || 'Region'}
            </p>
            {profileData?.farm_types && profileData.farm_types.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {profileData.farm_types.map((ft) => (
                  <span
                    key={ft}
                    className="font-body bg-surface-2 text-text-muted rounded-full px-2 py-0.5 text-[11px]"
                  >
                    {labelFrom(FARM_TYPE_OPTIONS, ft)}
                  </span>
                ))}
              </div>
            )}
            {profileData?.accommodation_available && (
              <span className="font-body bg-surface-2 text-text-muted inline-block rounded-full px-2 py-0.5 text-[11px]">
                Accommodation
              </span>
            )}
            <p className="font-body text-text-muted line-clamp-3 text-[12px]">
              {profileData?.about_farm || 'Add a few lines about your farm and they show here.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
