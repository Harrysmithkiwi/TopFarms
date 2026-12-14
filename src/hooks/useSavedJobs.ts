import { useState, useEffect, useCallback } from 'react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'

export function useSavedJobs(userId: string | null) {
  const [savedJobIds, setSavedJobIds] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!userId) {
      setLoading(false)
      return
    }
    supabase
      .from('saved_jobs')
      .select('job_id')
      .eq('user_id', userId)
      .then(({ data }) => {
        setSavedJobIds(new Set((data ?? []).map((r: { job_id: string }) => r.job_id)))
        setLoading(false)
      })
  }, [userId])

  const toggleSave = useCallback(
    async (jobId: string) => {
      if (!userId) return
      const wasSaved = savedJobIds.has(jobId)
      // Optimistic update
      setSavedJobIds((prev) => {
        const next = new Set(prev)
        if (wasSaved) {
          next.delete(jobId)
        } else {
          next.add(jobId)
        }
        return next
      })
      // supabase-js resolves with { error } rather than throwing, so a refused write has to
      // be read off the result; the catch only covers a network-level throw.
      try {
        const { error } = wasSaved
          ? await supabase.from('saved_jobs').delete().eq('user_id', userId).eq('job_id', jobId)
          : await supabase.from('saved_jobs').insert({ user_id: userId, job_id: jobId })
        if (error) throw error
      } catch {
        // Revert
        setSavedJobIds((prev) => {
          const next = new Set(prev)
          if (wasSaved) {
            next.add(jobId)
          } else {
            next.delete(jobId)
          }
          return next
        })
        toast.error(wasSaved ? 'Could not remove the saved job. Please try again.' : 'Could not save the job. Please try again.')
      }
    },
    [userId, savedJobIds],
  )

  const isSaved = useCallback((jobId: string) => savedJobIds.has(jobId), [savedJobIds])

  return { savedJobIds, isSaved, toggleSave, loading }
}
