/**
 * Phase 17 SRCH-14 + SRCH-15 — Saved searches dashboard list page.
 *
 * Mirrors MyApplications.tsx card-row layout:
 *   - DashboardLayout wrapper (with the seeker sidebar, like every seeker page)
 *   - rounded-12 empty state with a "Find work" link to /jobs
 *   - bg-surface border-[1.5px] border-border rounded-12 card rows
 *
 * Introduces the FIRST sonner action-bearing toast in the project:
 *   delete → optimistic hide → 5s undo toast → onAutoClose fires hard DELETE
 *   (sentinel `cancelled` flag flipped by Undo onClick — see RESEARCH §4).
 *
 * Inline rename: the pencil button → controlled Input with Enter (commit) /
 * Escape (revert) / blur (commit). Validation: trim non-empty, ≤100 chars
 * (CHECK constraint in migration 024).
 *
 * RLS: supabase.from('saved_searches') queries are auto-scoped by
 * `auth.uid() = user_id` policy from migration 024 — explicit `.eq('user_id', ...)`
 * on the SELECT is defence-in-depth and matches MyApplications precedent.
 */
import { useEffect, useState, useRef, useCallback } from 'react'
import { Link, useNavigate } from 'react-router'
import { Pencil, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { SavedTabs } from '@/components/ui/SavedTabs'
import { ErrorState } from '@/components/ui/ErrorState'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { buttonClasses } from '@/components/ui/buttonClasses'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import type { SavedSearch } from '@/types/domain'
import { sectorLabel } from '@/lib/savedSearch'

/** One value as words, several as a count: "rotary", "3 regions". */
function many(values: string[], plural: string): string | null {
  if (values.length === 0) return null
  return values.length === 1 ? values[0].replace(/_/g, ' ') : `${values.length} ${plural}`
}

/**
 * Quick filter summary for list-row chips: the keyword first, then the
 * distinctive filters JobSearch reads (JobSearch.tsx:295-406). The keyword
 * was ignored, so a keyword-only search read as "No filters" (W4-search-04).
 * Returns "No filters" when search_params is empty.
 */
function summarizeFilters(searchParamsStr: string): string {
  const params = new URLSearchParams(searchParamsStr)
  const parts: string[] = []
  const q = params.get('q')?.trim()
  if (q) parts.push(`\u201c${q}\u201d`)
  const sectors = params.getAll('sector')
  if (sectors.length > 0) parts.push(sectors.length === 1 ? sectorLabel(sectors[0]) : `${sectors.length} sectors`)
  for (const [key, plural] of [
    ['role_type', 'roles'],
    ['contract_type', 'contract types'],
  ] as const) {
    const part = many(params.getAll(key), plural)
    if (part) parts.push(part)
  }
  const shed = params.getAll('shed_type')
  if (shed.length > 0) parts.push(shed.length === 1 ? shed[0] : `${shed.length} shed types`)
  const region = params.getAll('region')
  if (region.length > 0) parts.push(region.length === 1 ? region[0] : `${region.length} regions`)
  if (params.getAll('accommodation_type').length > 0) parts.push('accommodation')
  if (params.get('visa') === 'true') parts.push('visa')
  if (params.get('salary_min') || params.get('salary_max')) parts.push('salary')
  if (params.getAll('herd_size').length > 0) parts.push('herd size')
  if (params.get('accredited')) parts.push('accredited')
  if (params.get('posted_recent')) parts.push('recently posted')
  // Only a search with no filter at all (page and sort are not filters) says so.
  if (parts.length === 0) return 'No filters'
  return parts.join(' · ')
}

/** Mirrors SavedSearchRow's line boxes (name 24, gap 4, summary 16; actions
 *  44 tall) so nothing shifts when the rows land. Shapes are aria-hidden; the
 *  page announces the wait once. */
function SkeletonCard() {
  return (
    <div
      aria-hidden="true"
      className="bg-surface border-border flex animate-pulse flex-col gap-2 rounded-12 border-[1.5px] p-4 motion-reduce:animate-none sm:flex-row sm:items-center sm:gap-3"
    >
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex h-6 items-center">
          <div className="bg-surface-2 h-4 w-1/2 rounded-8" />
        </div>
        <div className="flex h-4 items-center">
          <div className="bg-surface-2 h-3 w-3/4 rounded-8" />
        </div>
      </div>
      <div className="flex flex-shrink-0 items-center justify-end gap-1">
        <div className="bg-surface-2 h-11 w-16 rounded-full md:h-9" />
        <div className="bg-surface-2 h-11 w-11 rounded-full" />
        <div className="bg-surface-2 h-11 w-11 rounded-full" />
      </div>
    </div>
  )
}

const iconButton =
  'text-text-muted hover:bg-surface-2 hover:text-text focus-visible:outline-brand inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2'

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
  const renameRef = useRef<HTMLButtonElement>(null)
  /** Enter or Escape hands focus back to the pencil; a blur (focus went elsewhere) does not. */
  const refocus = useRef(false)

  // Focus input when entering edit mode
  useEffect(() => {
    if (editing) inputRef.current?.focus()
    else if (refocus.current) {
      refocus.current = false
      renameRef.current?.focus()
    }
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
    // Below sm the actions drop under the name, so a long name is not squeezed
    // into the ~140px left beside Load and two 44px icon buttons at 390px.
    <div className="bg-surface border-border flex flex-col gap-2 rounded-12 border-[1.5px] p-4 sm:flex-row sm:items-center sm:gap-3">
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
                refocus.current = true
                commit()
              }
              if (e.key === 'Escape') {
                e.preventDefault()
                refocus.current = true
                setDraft(row.name)
                setEditing(false)
              }
            }}
            disabled={saving}
            aria-label="Edit saved search name"
            maxLength={100}
          />
        ) : (
          <h2 className="font-body text-text truncate text-base font-bold">{row.name}</h2>
        )}
        <p className="font-body text-label text-text-muted">
          {summarizeFilters(row.search_params)}
        </p>
      </div>

      <div className="flex flex-shrink-0 items-center justify-end gap-1">
        <Button variant="primary" size="sm" onClick={() => onLoad(row.search_params)}>
          Load
        </Button>
        {/* Rename was a click on the name, which read as a link that should load
            the search (W4-search-05). Now it is its own visible control. */}
        <button
          ref={renameRef}
          type="button"
          onClick={() => setEditing(true)}
          disabled={editing}
          className={`${iconButton} disabled:opacity-50`}
          aria-label={`Rename ${row.name}`}
        >
          <Pencil className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onDelete(row)}
          className={`${iconButton} hover:text-danger-text-on-bg`}
          aria-label={`Delete ${row.name}`}
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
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
        toast.success(`\u201c${row.name}\u201d deleted`, {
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
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-brand-900 text-display-m font-black">
            Saved searches
          </h1>
          {!loading && !loadError && rows.length > 0 && (
            <span className="font-body bg-surface-2 text-text-muted rounded-full px-2.5 py-1 text-xs font-medium">
              {rows.length}
            </span>
          )}
        </div>

        <SavedTabs />

        {loading && (
          <div className="space-y-3">
            <span role="status" aria-live="polite" className="sr-only">
              Loading your saved searches
            </span>
            <SkeletonCard />
            <SkeletonCard />
          </div>
        )}

        {!loading && loadError && (
          <ErrorState message="We could not load your saved searches" onRetry={handleRetry} />
        )}

        {!loading && !loadError && rows.length === 0 && (
          <div className="bg-surface border-border rounded-12 border p-12 text-center">
            <p className="font-body text-text mb-2 text-base font-bold">
              You haven't saved any searches yet.
            </p>
            <p className="text-text-muted mb-5 text-sm">
              Save your filters on the job search page to come back to them later.
            </p>
            <Link to="/jobs" className={buttonClasses({ size: 'md' })}>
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
