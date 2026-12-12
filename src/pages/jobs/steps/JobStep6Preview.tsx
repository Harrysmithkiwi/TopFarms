import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { reportError } from '@/lib/observability'
import { Button } from '@/components/ui/Button'
import { Pending } from '@/components/ui/Pending'
import { ErrorState } from '@/components/ui/ErrorState'
import { FARM_TYPE_OPTIONS, labelFrom } from '@/types/domain'

interface JobPreviewData {
  id: string
  title: string
  role_type: string
  region: string
  sector: string
  contract_type: string
  start_date?: string
  herd_size_min?: number
  herd_size_max?: number
  shed_type?: string[]
  salary_min?: number
  salary_max?: number
  benefits?: string[]
  description_overview?: string
  description_daytoday?: string
  description_offer?: string
  description_ideal?: string
  visa_sponsorship?: boolean
  couples_welcome?: boolean
  accommodation?: {
    available?: boolean
    type?: string
    pets?: boolean
    couples?: boolean
    family?: boolean
    utilities_included?: boolean
  }
  job_skills?: {
    requirement_level: string
    skills: {
      id: string
      name: string
      category: string
    }
  }[]
}

interface Step6Props {
  jobId: string
  onComplete: () => void
  onBack?: () => void
  onGoToStep: (step: number) => void
}

interface SectionProps {
  title: string
  stepIndex: number
  onGoToStep: (step: number) => void
  children: React.ReactNode
}

function PreviewSection({ title, stepIndex, onGoToStep, children }: SectionProps) {
  return (
    <div className="border-border border-b pb-4 last:border-0 last:pb-0">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="font-body text-text text-base font-bold">{title}</h3>
        {/* 44px target; the name carries the section so five "Edit" buttons are told apart. */}
        <button
          type="button"
          onClick={() => onGoToStep(stepIndex)}
          aria-label={`Edit ${title.toLowerCase()}`}
          className="font-body text-brand hover:text-brand-900 focus-visible:outline-brand rounded-8 -mr-3 inline-flex min-h-11 items-center px-3 text-sm font-medium underline-offset-2 transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          Edit
        </button>
      </div>
      {children}
    </div>
  )
}

interface DataRowProps {
  label: string
  value?: string | number | boolean | string[] | null
}

function DataRow({ label, value }: DataRowProps) {
  if (
    value === undefined ||
    value === null ||
    value === '' ||
    (Array.isArray(value) && value.length === 0)
  ) {
    return null
  }

  let displayValue: string
  if (typeof value === 'boolean') {
    displayValue = value ? 'Yes' : 'No'
  } else if (Array.isArray(value)) {
    displayValue = value.join(', ')
  } else {
    displayValue = String(value)
  }

  return (
    <div className="flex gap-2 text-sm">
      <span className="text-text-muted min-w-[160px]">{label}</span>
      <span className="text-text font-body">{displayValue}</span>
    </div>
  )
}

function DescriptionBlock({ label, text }: { label: string; text?: string }) {
  if (!text?.trim()) return null
  return (
    <div className="space-y-1">
      <p className="font-body text-text text-sm font-medium">{label}</p>
      <p className="text-text font-body text-sm leading-relaxed whitespace-pre-line">{text}</p>
    </div>
  )
}

const CONTRACT_LABELS: Record<string, string> = {
  permanent: 'Permanent',
  contract: 'Contract',
  casual: 'Casual',
}

function formatSalary(min?: number, max?: number): string | null {
  if (!min && !max) return null
  const fmt = (n: number) => `$${n.toLocaleString()}`
  if (min && max) return `${fmt(min)} – ${fmt(max)} per year`
  if (min) return `From ${fmt(min)} per year`
  if (max) return `Up to ${fmt(max)} per year`
  return null
}

export function JobStep6Preview({ jobId, onComplete, onBack, onGoToStep }: Step6Props) {
  const [job, setJob] = useState<JobPreviewData | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [reloadNonce, setReloadNonce] = useState(0)

  useEffect(() => {
    async function loadJob() {
      const { data, error } = await supabase
        .from('jobs')
        .select('*, job_skills(requirement_level, skills(id, name, category))')
        .eq('id', jobId)
        .single()

      if (error) {
        reportError('job step 6: load preview', error)
        setLoadError(true)
      } else {
        setJob(data as unknown as JobPreviewData)
      }
      setLoading(false)
    }

    loadJob()
  }, [jobId, reloadNonce])

  if (loading) {
    return <Pending label="Loading your listing preview" className="py-16" />
  }

  // W5-post-job-steps-02: a failed load was a dead end mid-wizard (no retry, no Back).
  if (loadError || !job) {
    return (
      <div className="space-y-6">
        <ErrorState
          message="We could not load your listing preview"
          onRetry={() => {
            setLoadError(false)
            setLoading(true)
            setReloadNonce((n) => n + 1)
          }}
        />
        {onBack && (
          <Button type="button" variant="ghost" size="md" onClick={onBack}>
            Back
          </Button>
        )}
      </div>
    )
  }

  const salaryDisplay = formatSalary(job.salary_min, job.salary_max)
  const requiredSkills = job.job_skills?.filter((js) => js.requirement_level === 'required') ?? []
  const preferredSkills = job.job_skills?.filter((js) => js.requirement_level === 'preferred') ?? []

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-text text-lg font-bold">Preview your listing</h2>
        <p className="text-text-muted mt-1 text-sm">
          This is what seekers will see. Check each section before you publish.
        </p>
      </div>

      <div className="space-y-4">
        {/* Header */}
        <PreviewSection title="Job basics" stepIndex={0} onGoToStep={onGoToStep}>
          <div className="space-y-1">
            <p className="font-body text-text text-[17px] leading-[23px] font-bold">{job.title}</p>
            <div className="mt-1 flex flex-wrap gap-2">
              <span className="font-body bg-surface-2 text-text-muted text-micro inline-flex items-center rounded-full px-2 py-0.5 font-medium">
                {labelFrom(FARM_TYPE_OPTIONS, job.sector)}
              </span>
              <span className="font-body bg-surface-2 text-text-muted text-micro inline-flex items-center rounded-full px-2 py-0.5 font-medium">
                {job.role_type}
              </span>
              <span className="font-body bg-surface-2 text-text-muted text-micro inline-flex items-center rounded-full px-2 py-0.5 font-medium">
                {job.region}
              </span>
            </div>
            <div className="mt-2 space-y-1">
              <DataRow
                label="Contract type"
                value={CONTRACT_LABELS[job.contract_type] ?? job.contract_type}
              />
              {job.start_date && (
                <DataRow
                  label="Start date"
                  value={new Date(job.start_date).toLocaleDateString('en-NZ')}
                />
              )}
            </div>
          </div>
        </PreviewSection>

        {/* Farm Details */}
        <PreviewSection title="Farm details" stepIndex={1} onGoToStep={onGoToStep}>
          <div className="space-y-1">
            {job.shed_type && job.shed_type.length > 0 && (
              <DataRow label="Shed type" value={job.shed_type} />
            )}
            {(job.herd_size_min || job.herd_size_max) && (
              <DataRow
                label="Herd size"
                value={
                  job.herd_size_min && job.herd_size_max
                    ? `${job.herd_size_min} – ${job.herd_size_max}`
                    : job.herd_size_min
                      ? `From ${job.herd_size_min}`
                      : `Up to ${job.herd_size_max}`
                }
              />
            )}
            <DataRow label="Visa sponsorship" value={job.visa_sponsorship} />
            <DataRow label="Couples welcome" value={job.couples_welcome} />
            {job.accommodation?.available && (
              <>
                <DataRow label="Accommodation" value="Available" />
                {job.accommodation.type && (
                  <DataRow label="Accommodation type" value={job.accommodation.type} />
                )}
                {job.accommodation.pets && <DataRow label="Pets allowed" value={true} />}
                {job.accommodation.couples && <DataRow label="Suitable for couples" value={true} />}
                {job.accommodation.family && <DataRow label="Suitable for families" value={true} />}
                {job.accommodation.utilities_included && (
                  <DataRow label="Utilities included" value={true} />
                )}
              </>
            )}
            {!job.shed_type?.length &&
              !job.herd_size_min &&
              !job.herd_size_max &&
              !job.visa_sponsorship &&
              !job.couples_welcome &&
              !job.accommodation?.available && (
                <p className="text-text-muted text-sm">No farm details added</p>
              )}
          </div>
        </PreviewSection>

        {/* Skills */}
        <PreviewSection title="Skills" stepIndex={2} onGoToStep={onGoToStep}>
          {requiredSkills.length === 0 && preferredSkills.length === 0 ? (
            <p className="text-text-muted text-sm">No skills selected</p>
          ) : (
            <div className="space-y-3">
              {requiredSkills.length > 0 && (
                <div>
                  <p className="font-body text-text-muted mb-1.5 text-sm font-medium">Required</p>
                  <div className="flex flex-wrap gap-1.5">
                    {requiredSkills.map((js) => (
                      <span
                        key={js.skills.id}
                        className="font-body bg-surface-2 text-text-muted text-micro inline-flex items-center rounded-full px-2 py-0.5 font-medium"
                      >
                        {js.skills.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {preferredSkills.length > 0 && (
                <div>
                  <p className="font-body text-text-muted mb-1.5 text-sm font-medium">Preferred</p>
                  <div className="flex flex-wrap gap-1.5">
                    {preferredSkills.map((js) => (
                      <span
                        key={js.skills.id}
                        className="font-body bg-surface-2 text-text-muted text-micro inline-flex items-center rounded-full px-2 py-0.5 font-medium"
                      >
                        {js.skills.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </PreviewSection>

        {/* Compensation */}
        <PreviewSection title="Compensation" stepIndex={3} onGoToStep={onGoToStep}>
          <div className="space-y-1">
            {salaryDisplay ? (
              <DataRow label="Salary" value={salaryDisplay} />
            ) : (
              <p className="text-text-muted text-sm">Salary not specified</p>
            )}
            {job.benefits && job.benefits.length > 0 && (
              <DataRow label="Benefits" value={job.benefits} />
            )}
          </div>
        </PreviewSection>

        {/* Description */}
        <PreviewSection title="Description" stepIndex={4} onGoToStep={onGoToStep}>
          {!job.description_overview &&
          !job.description_daytoday &&
          !job.description_offer &&
          !job.description_ideal ? (
            <p className="text-text-muted text-sm">No description added</p>
          ) : (
            <div className="space-y-3">
              <DescriptionBlock label="Role overview" text={job.description_overview} />
              <DescriptionBlock label="Day-to-day" text={job.description_daytoday} />
              <DescriptionBlock label="What we offer" text={job.description_offer} />
              <DescriptionBlock label="Ideal candidate" text={job.description_ideal} />
            </div>
          )}
        </PreviewSection>
      </div>

      {/* Actions */}
      <div className="flex justify-between pt-2">
        {onBack && (
          <Button type="button" variant="ghost" size="md" onClick={onBack}>
            Back
          </Button>
        )}
        <Button
          type="button"
          variant="primary"
          size="md"
          className={onBack ? '' : 'ml-auto'}
          onClick={onComplete}
        >
          Continue to publish
        </Button>
      </div>
    </div>
  )
}
