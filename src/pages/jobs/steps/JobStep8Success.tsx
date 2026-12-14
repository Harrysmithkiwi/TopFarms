import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { CheckCircle, Share2, Briefcase, LayoutDashboard } from 'lucide-react'
import { toast } from 'sonner'
import { track } from '@vercel/analytics'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/Button'
import { buttonClasses } from '@/components/ui/buttonClasses'

interface JobStep8SuccessProps {
  jobId: string
}

interface JobBasics {
  title: string
  region: string
}

export function JobStep8Success({ jobId }: JobStep8SuccessProps) {
  const [job, setJob] = useState<JobBasics | null>(null)

  useEffect(() => {
    // Funnel: the success screen only renders after the publish flow completes.
    track('job_publish', { jobId })

    async function loadJob() {
      const { data } = await supabase.from('jobs').select('title, region').eq('id', jobId).single()

      if (data) {
        setJob(data as JobBasics)
      }
    }
    loadJob()
  }, [jobId])

  const listingUrl = `${window.location.origin}/jobs/${jobId}`

  async function handleShare() {
    try {
      await navigator.clipboard.writeText(listingUrl)
      toast.success('Link copied')
    } catch {
      toast.error('Could not copy link. Please copy it manually.')
    }
  }

  return (
    <div className="flex flex-col items-center space-y-6 py-8 text-center">
      {/* Success icon */}
      <div className="bg-brand-50 flex h-16 w-16 items-center justify-center rounded-full">
        <CheckCircle aria-hidden="true" className="text-brand h-10 w-10" />
      </div>

      {/* Heading. The page h1 already reads "Your job is live" in Display M, so this is the
          step's own h2 at the step-heading size, and a status region so it is announced. */}
      <div role="status" className="space-y-2">
        <h2 className="text-text text-lg font-bold">Your listing is live and searchable</h2>
        {job && (
          <p className="text-text-muted text-sm">
            {job.title} &middot; {job.region}
          </p>
        )}
      </div>

      {/* Truth pass 2026-07-30 (audit P0-10): a hardcoded stats grid lived here —
          "3 avg days to first applicant", "120+ seekers in match pool", "85%
          actively looking" — shown to an employer immediately after publishing
          (and paying), against a database holding 3 seekers and 0 jobs. All three
          were fabricated. The 2026-07-08 truth pass caught TestimonialsSection and
          TrustedByStrip but missed this block.
          Do NOT reintroduce numbers here unless they are read from a live source
          (see CountersSection, which uses the real get_platform_stats RPC). */}

      {/* What happens next — process, not statistics. */}
      <div className="bg-surface-2 rounded-12 w-full max-w-md p-4 text-left">
        <h3 className="font-body text-text text-sm font-bold">What happens next</h3>
        <ul className="font-body text-text-muted mt-2 space-y-1.5 text-sm">
          <li>Your listing is live and searchable now.</li>
          <li>We match people to what this role actually needs, and show you why each one fits.</li>
          <li>You&rsquo;ll get an email when someone applies.</li>
        </ul>
      </div>

      {/* Actions */}
      <div className="w-full max-w-xs space-y-3">
        <Link
          to={`/jobs/${jobId}`}
          className={buttonClasses({ variant: 'primary', size: 'lg', className: 'w-full gap-2' })}
        >
          <Briefcase aria-hidden="true" className="h-4 w-4" />
          View listing
        </Link>

        <Button type="button" variant="outline" size="lg" className="w-full" onClick={handleShare}>
          <Share2 aria-hidden="true" className="mr-2 h-4 w-4" />
          Share listing
        </Button>

        <Link
          to="/dashboard/employer"
          className={buttonClasses({
            variant: 'ghost',
            size: 'md',
            className: 'text-text-muted w-full gap-2',
          })}
        >
          <LayoutDashboard aria-hidden="true" className="h-4 w-4" />
          Back to dashboard
        </Link>
      </div>

      {/* "Post a job" is the only label for this action, so the "another" lives in the
          heading, not the button (W5-post-job-steps-01). */}
      <div className="border-border w-full max-w-xs space-y-3 border-t pt-6">
        <h3 className="font-body text-text text-sm font-bold">Hiring for another role?</h3>
        <Link
          to="/jobs/new"
          className={buttonClasses({ variant: 'outline', size: 'md', className: 'w-full' })}
        >
          Post a job
        </Link>
      </div>
    </div>
  )
}
