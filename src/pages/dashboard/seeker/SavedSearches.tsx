/**
 * Phase 17 SRCH-14 + SRCH-15 — Saved searches dashboard list page.
 *
 * Mirrors MyApplications.tsx card-row layout:
 *   - DashboardLayout hideSidebar wrapper
 *   - rounded-12 empty state with Link to /jobs
 *   - bg-surface border-[1.5px] border-border rounded-12 card rows
 *
 * Introduces the FIRST sonner action-bearing toast in the project:
 *   delete → optimistic hide → 5s undo toast → onAutoClose fires hard DELETE
 *   (sentinel `cancelled` flag flipped by Undo onClick — see RESEARCH §4).
 *
 * Inline rename: click name → controlled Input with Enter (commit) /
 * Escape (revert) / blur (commit). Validation: trim non-empty, ≤100 chars
 * (CHECK constraint in migration 024).
 *
 * RLS: supabase.from('saved_searches') queries are auto-scoped by
 * `auth.uid() = user_id` policy from migration 024 — explicit `.eq('user_id', ...)`
 * on the SELECT is defence-in-depth and matches MyApplications precedent.
 */
import { useEffect, useState, useRef, useCallback } from 'react'
import { Link, useNavigate } from 'react-router'
import { Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { SavedTabs } from '@/components/ui/SavedTabs'
import { ErrorState } from '@/components/ui/ErrorState'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import type { SavedSearch } from '@/types/domain'

/**
 * Quick filter summary for list-row chips: top distinctive keys.
 * Returns "No filters" when search_params is empty.
 */
function summarizeFilters(searchParamsStr: string): string {
  const params = new URLSearchParams(searchParamsStr)
  const parts: string[] = []
  const shed = params.getAll('shed_type')
  if (shed.length > 0) parts.push(shed.length === 1 ? shed[0] : `${shed.length} shed types`)
  const region = params.getAll('region')
  if (region.length > 0) parts.push(region.length === 1 ? region[0] : `${region.length} regions`)
  if (params.getAll('accommodation_type').length > 0) parts.push('accommodation')
  if (params.get('visa') === 'true') parts.push('visa')
  if (parts.length === 0) return 'No filters'
  return parts.join(' · ')
}

function SkeletonCard() {
  return (
    <div className="bg-surface border-border animate-pulse rounded-12 border-[1.5px] p-4">
      <div className="space-y-2">
        <div className="bg-surface-2 h-4 w-1/2 rounded" />
        <div className="bg-surface-2 h-3 w-3/4 rounded" />
      </div>
    </div>
  )
}

interface SavedSearchRowProps {
  row: SavedSearch
  onLoad: (params: string) => void
  onDelete: (row: SavedSearch) => void
  onRename: (id: string, newName: string) => Promise<void>
}

function SavedSearchRow({ row, onLoad, onDelete, onRename }: SavedSearchRowProps) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(row.name)
  const [saving, setSaving] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  // Focus input when entering edit mode
  useEffect(() => {
    if (editing) inputRef.current?.focus()
  }, [editing])

  // Sync local draft when row.name changes externally (e.g. parent re-fetch)
  useEffect(() => {
    setDraft(row.name)
  }, [row.name])

  async function commit() {
    const trimmed = draft.trim()
    if (trimmed === row.name) {
      setEditing(false)
      return
    }
    if (trimmed.length === 0 || trimmed.length > 100) {
      toast.error('Name must be 1-100 characters')
      setDraft(row.name)
      setEditing(false)
      return
    }
    setSaving(true)
    try {
      await onRename(row.id, trimmed)
    } finally {
      setSaving(false)
      setEditing(false)
    }
  }

  return (
    <div className="bg-surface border-border flex items-center gap-3 rounded-12 border-[1.5px] p-4">
      <div className="min-w-0 flex-1 space-y-1">
        {editing ? (
          <Input
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                commit()
              }
              if (e.key === 'Escape') {
                e.preventDefault()
                setDraft(row.name)
                setEditing(false)
              }
            }}
            disabled={saving}
            aria-label="Edit saved search name"
            maxLength={100}
          />
        ) : (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="font-body w-full truncate text-left text-base font-semibold hover:underline text-text"
            aria-label={`Rename ${row.name}`}
          >
            {row.name}
          </button>
        )}
        <p className="font-body text-label text-text-muted">
          {summarizeFilters(row.search_params)}
        </p>
      </div>

      <div className="flex flex-shrink-0 items-center gap-2">
        <Button variant="primary" size="sm" onClick={() => onLoad(row.search_params)}>
          Load
        </Button>
        <button
          type="button"
          onClick={() => onDelete(row)}
          className="hover:bg-surface-2 flex h-9 w-9 items-center justify-center rounded-8 transition-colors"
          aria-label={`Delete ${row.name}`}
        >
          <Trash2 className="text-text-muted h-4 w-4" />
        </button>
      </div>
    </div>
  )
}

export function SavedSearches() {
  const { session } = useAuth()
  const navigate = useNavigate()
  const [rows, setRows] = useState<SavedSearch[]>([])
  const [loading, setLoading] = useState(true)
  /**
   * A failed load used to fire a toast and fall through to the empty state,
   * telling the seeker their saved searches do not exist (W4-search-01). The
   * inline ErrorState replaces that toast — one error idiom, and it keeps
   * loading, empty and failed distinct (ErrorState.tsx:13-16).
   *
   * There is no unauthorised branch here on purpose: the route is wrapped in
   * ProtectedRoute requiredRole="seeker", which holds on loading and redirects
   * a sessionless visitor to /login (ProtectedRoute.tsx:24-35), so these
   * children never render without a session.
   */
  const [loadError, setLoadError] = useState(false)
  /** Bumped by Retry to re-run the load effect. */
  const [reloadNonce, setReloadNonce] = useState(0)

  useEffect(() => {
    if (!session?.user?.id) {
      setLoading(false)
      return
    }
    let cancelled = false
    ;(async () => {
      const { data, error } = await supabase
        .from('saved_searches')
        .select('id, user_id, name, search_params, created_at, updated_at')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false })
      if (cancelled) return
      if (error) {
        setLoadError(true)
        setLoading(false)
        return
      }
      setRows((data ?? []) as SavedSearch[])
      setLoading(false)
    })()
    return () => {
      cancelled = true
    }
  }, [session?.user?.id, reloadNonce])

  // Clearing the error without setting loading back to true would flash the
  // empty copy through the refetch — the W4-dash-01 shape.
  const handleRetry = useCallback(() => {
    setLoadError(false)
    setLoading(true)
    setReloadNonce((n) => n + 1)
  }, [])

  const handleLoad = useCallback(
    (params: string) => {
      navigate(`/jobs?${params}`, { replace: false })
      window.scrollTo({ top: 0 })
    },
    [navigate],
  )

  // Delete-first with an undo that re-inserts (2026-08-29, design-critic
  // finding 8). The original committed the DELETE in onAutoClose only, so a
  // toast dismissed any other way — manual close, pushed out by a newer toast,
  // page refresh — never ran it: the row was gone from the UI but alive in the
  // DB, reappearing on the next load.
  const handleDelete = useCallback((row: SavedSearch) => {
    setRows((prev) => prev.filter((r) => r.id !== row.id))

    const restore = () =>
      setRows((prev) =>
        [row, ...prev].sort(
          (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
        ),
      )

    supabase
      .from('saved_searches')
      .delete()
      .eq('id', row.id)
      .then(({ error }) => {
        if (error) {
          toast.error('Could not delete saved search')
          restore()
          return
        }
        toast.success(`"${row.name}" deleted`, {
          duration: 5000,
          action: {
            label: 'Undo',
            onClick: async () => {
              // Re-insert with the original id and timestamps — RLS scopes the
              // insert to the owner, and the id was just freed by the delete.
              const { error: undoError } = await supabase.from('saved_searches').insert({
                id: row.id,
                user_id: row.user_id,
                name: row.name,
                search_params: row.search_params,
                created_at: row.created_at,
                updated_at: row.updated_at,
              })
              if (undoError) {
                toast.error('Could not restore saved search')
                return
              }
              restore()
            },
          },
        })
      })
  }, [])

  const handleRename = useCallback(async (id: string, newName: string) => {
    const nowIso = new Date().toISOString()
    const { error } = await supabase
      .from('saved_searches')
      .update({ name: newName, updated_at: nowIso })
      .eq('id', id)
    if (error) {
      toast.error('Could not rename saved search')
      return
    }
    setRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, name: newName, updated_at: nowIso } : r)),
    )
  }, [])

  return (
    <DashboardLayout hideSidebar>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <h1
            className="font-display text-[36px] leading-[44px] font-medium text-brand-900"
          >
            Saved searches
          </h1>
          {!loading && rows.length > 0 && (
            <span
              className="font-body bg-surface-2 text-text-muted rounded-full px-2.5 py-1 text-xs font-semibold"
            >
              {rows.length}
            </span>
          )}
        </div>

        <SavedTabs />

        {loading && (
          <div className="space-y-3">
            <SkeletonCard />
            <SkeletonCard />
          </div>
        )}

        {!loading && loadError && (
          <ErrorState message="We couldn't load your saved searches" onRetry={handleRetry} />
        )}

        {!loading && !loadError && rows.length === 0 && (
          <div
            className="rounded-12 p-12 text-center bg-surface-2"
          >
            <p
              className="font-body mb-2 text-base font-semibold text-text"
            >
              You haven't saved any searches yet.
            </p>
            <p className="mb-4 text-sm text-text-muted">
              Save your filters on the job search page to come back to them later.
            </p>
            <Link to="/jobs" className="font-body text-brand-hover text-sm font-semibold hover:underline">
              Find work
            </Link>
          </div>
        )}

        {!loading && !loadError && rows.length > 0 && (
          <div className="space-y-3">
            {rows.map((row) => (
              <SavedSearchRow
                key={row.id}
                row={row}
                onLoad={handleLoad}
                onDelete={handleDelete}
                onRename={handleRename}
              />
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
