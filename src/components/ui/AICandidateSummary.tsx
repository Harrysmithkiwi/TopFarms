import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

interface AICandidateSummaryProps {
  applicationId: string
  jobId: string
  seekerId: string
  cachedSummary: string | null
  onSummaryLoaded: (summary: string) => void
  isExpanded: boolean
}

export function AICandidateSummary({
  applicationId,
  jobId,
  seekerId,
  cachedSummary,
  onSummaryLoaded,
  isExpanded,
}: AICandidateSummaryProps) {
  const [summary, setSummary] = useState<string | null>(cachedSummary)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (!isExpanded || summary || loading) return

    async function generate() {
      setLoading(true)
      setError(false)
      try {
        const { data, error: fnError } = await supabase.functions.invoke(
          'generate-candidate-summary',
          {
            body: { application_id: applicationId, job_id: jobId, seeker_id: seekerId },
          },
        )
        if (fnError) throw fnError
        if (data?.summary) {
          setSummary(data.summary)
          onSummaryLoaded(data.summary)
        }
      } catch {
        setError(true)
      } finally {
        setLoading(false)
      }
    }

    generate()
  }, [isExpanded])

  if (!isExpanded) return null

  return (
    <div className="border-ai/20 bg-ai-bg mb-4 rounded-12 border p-4">
      <p className="font-body text-micro text-ai-text-on-bg mb-2 font-bold tracking-wide uppercase">
        AI summary
      </p>
      {loading && (
        <div className="space-y-2">
          <div className="bg-ai/10 h-3 animate-pulse rounded-8" />
          <div className="bg-ai/10 h-3 w-4/5 animate-pulse rounded-8" />
          <div className="bg-ai/10 h-3 w-3/5 animate-pulse rounded-8" />
          <p className="font-body text-ai-text-on-bg mt-1 text-xs" role="status">
            Analysing candidate fit…
          </p>
        </div>
      )}
      {error && (
        <p className="font-body text-text-muted text-[13px]">
          Summary unavailable. Expand this panel again to retry.
        </p>
      )}
      {summary && !loading && (
        <p className="font-body text-text text-[13px] leading-relaxed">{summary}</p>
      )}
    </div>
  )
}
