import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { Inbox, Send, Clock, CalendarClock } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { Shimmer } from '@/components/ui/Skeleton'
import { ErrorState } from '@/components/ui/ErrorState'

/**
 * LeadsWorklist — the "what do I do next" rollup (Admin Portal v2 stretch #2).
 * One `admin_leads_worklist` RPC → four clickable tiles + the follow-ups actually
 * due today. Sits at the top of Employer staging so the morning starts here
 * instead of hunting across staging / outreach / leads.
 *
 * Wave 6 (W6-leads-staging-10): it used to return null while loading and on
 * error, so the tiles popped in above the table and a failed load looked like a
 * quiet morning. Now it holds the tiles' space while loading and says when it
 * could not load, with a retry.
 */

interface Worklist {
  to_review: number
  to_send: number
  awaiting_reply: number
  followups_due: number
  followups: { id: string; name: string; date: string }[]
}

interface Tile {
  key: keyof Omit<Worklist, 'followups'>
  label: string
  icon: React.ComponentType<{ size?: number; 'aria-hidden'?: boolean }>
  to: string
}

const TILES: Tile[] = [
  { key: 'to_review', label: 'To review', icon: Inbox, to: '/admin/leads/staging' },
  { key: 'to_send', label: 'Drafts to send', icon: Send, to: '/admin/leads/outreach' },
  { key: 'awaiting_reply', label: 'Awaiting reply', icon: Clock, to: '/admin/leads' },
  { key: 'followups_due', label: 'Follow-ups due', icon: CalendarClock, to: '/admin/leads' },
]

const RING = 'focus-visible:outline-brand focus-visible:outline-2 focus-visible:outline-offset-2'

export function LeadsWorklist() {
  const navigate = useNavigate()
  const [data, setData] = useState<Worklist | null>(null)
  const [errored, setErrored] = useState(false)
  // Bumped by Retry: re-runs the fetch, and clearing `errored` re-enters loading.
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let live = true
    void supabase.rpc('admin_leads_worklist' as never).then(({ data, error }) => {
      if (!live) return
      if (error) {
        console.error('admin_leads_worklist failed', error)
        setErrored(true)
        return
      }
      setData(data as unknown as Worklist)
    })
    return () => {
      live = false
    }
  }, [attempt])

  if (errored)
    return (
      <ErrorState
        compact
        message="We could not load the worklist. The queue below still works."
        onRetry={() => {
          setErrored(false)
          setData(null)
          setAttempt((n) => n + 1)
        }}
      />
    )

  if (!data)
    return (
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <span role="status" aria-live="polite" className="sr-only">
          Loading the worklist
        </span>
        {TILES.map((t) => (
          <Shimmer key={t.key} className="h-[74px]" />
        ))}
      </div>
    )

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {TILES.map((t) => {
          const count = data[t.key]
          // A zero tile reads quieter through its number, not through opacity:
          // 0.6 opacity took the muted label to about 3:1 (W6-leads-staging-04).
          const active = count > 0
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => navigate(t.to)}
              className={`border-border bg-surface hover:border-border-strong text-text-muted rounded-8 flex min-h-11 items-center gap-3 border p-4 text-left transition-colors ${RING}`}
            >
              <t.icon size={18} aria-hidden />
              <div>
                <div
                  className={`text-[20px] leading-6 font-bold ${active ? 'text-text' : 'text-text-muted'}`}
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {count}
                </div>
                <div className="text-label text-text-muted">{t.label}</div>
              </div>
            </button>
          )
        })}
      </div>

      {data.followups.length > 0 && (
        <div className="border-border bg-surface rounded-8 border p-3">
          <h2 className="text-label text-text-muted mb-2 font-medium">Follow-ups due</h2>
          <ul className="space-y-1">
            {data.followups.map((f) => (
              <li key={f.id}>
                <button
                  type="button"
                  onClick={() => navigate('/admin/leads')}
                  className={`hover:bg-surface-2 text-label rounded-8 flex min-h-11 w-full items-center justify-between px-2 text-left transition-colors ${RING}`}
                >
                  <span className="text-text">{f.name}</span>
                  <span className="text-text-muted">{f.date}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
