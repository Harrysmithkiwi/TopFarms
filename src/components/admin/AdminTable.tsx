import { useState, useEffect, useMemo, useCallback, type ReactNode } from 'react'
import { Search, ArrowUp, ArrowDown, ChevronsUpDown } from 'lucide-react'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Pagination } from '@/components/ui/Pagination'
import { Checkbox } from '@/components/ui/Checkbox'
import { Card } from '@/components/tremor/Card'
import { TableSkeleton } from '@/components/ui/Skeleton'
import { ErrorState } from '@/components/ui/ErrorState'
import { supabase } from '@/lib/supabase'

type AdminListRpc =
  | 'admin_list_employers'
  | 'admin_list_seekers'
  | 'admin_list_jobs'
  | 'admin_list_placements'
  | 'admin_list_document_queue'
  | 'admin_list_verification_queue'
  | 'admin_skill_coverage'
  | 'admin_list_analytics_events'
  | 'admin_leads_staging_list'
  | 'admin_leads_list'
  | 'admin_outreach_list'

type SortDir = 'asc' | 'desc'

/** null = fine. Distinguishes "the server refused you" from "the call broke". */
type Failure = 'error' | 'unauthorised' | null

/**
 * Is this PostgREST error the admin gate refusing us, rather than a fault?
 *
 * Verified against prod 2026-08-07 by calling admin_list_* with a real
 * non-admin session, not inferred from the migration:
 *   anonymous            -> 42501 "permission denied for function admin_list_employers"
 *   signed-in non-admin  -> P0001 "Forbidden: admin role required"
 *
 * P0001 is plpgsql's generic RAISE, so the message is checked too — a future
 * business-rule RAISE in one of these RPCs must not read as an auth failure.
 */
// eslint-disable-next-line react-refresh/only-export-components -- shared with ProfileDrawer; HMR full-reload is fine
export function isAuthFailure(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false
  if (error.code === '42501') return true
  return error.code === 'P0001' && /forbidden|not authenticated/i.test(error.message ?? '')
}

interface AdminTableProps<TRow> {
  /** Name of the SECURITY DEFINER RPC to call (e.g., 'admin_list_employers'). */
  rpc: AdminListRpc
  /** Whether the RPC accepts a search param (placements does not). */
  searchable?: boolean
  /**
   * Whether the RPC accepts p_limit/p_offset pagination params. Default true.
   * Set false for bounded-dataset RPCs whose Postgres signature has no
   * pagination args — sending them anyway makes PostgREST fail to resolve
   * the function. `admin_skill_coverage()` is such a case (24-row bounded
   * dataset, no pagination args on the function).
   */
  paginated?: boolean
  /** Placeholder text for the search input. */
  searchPlaceholder?: string
  /** Column headers — array of {key, label} objects. */
  /**
   * Column headers. A column with `sortKey` becomes a clickable, server-sorted
   * header — `sortKey` is the allowlist token the RPC validates (e.g.
   * 'captured'). Columns without `sortKey` are inert (the default), so screens
   * that don't opt in are byte-identical to before.
   */
  columns: { key: string; label: string; sortKey?: string }[]
  /**
   * Initial server sort. Sets the RPC's p_sort/p_dir and the header indicator.
   * Only meaningful alongside `sortKey` columns; omit for unsorted tables.
   */
  defaultSort?: { key: string; dir: SortDir }
  /**
   * Extra RPC args forwarded verbatim (e.g. `{ p_source: 'mine' }` for a
   * server-side filter). Changing them refetches and resets to page 1 — same
   * lifecycle as search/sort. The RPC validates them; AdminTable just passes
   * them through. Generic so future filters (and T-5's outreach sort) reuse it.
   */
  extraArgs?: Record<string, unknown>
  /**
   * Optional controls rendered in the card header beside the search (e.g. a
   * source-filter segmented control), so filter + search + table stay one card.
   */
  toolbar?: ReactNode
  /**
   * Render a single row. Receives the row payload, click handler, and the
   * active (debounced) search term — so a row can surface WHY it matched when
   * the hit isn't in a visible column (e.g. a locality buried in raw post text).
   */
  renderRow: (row: TRow, onClick: () => void, search: string) => ReactNode
  /** Called when a row is clicked — typically opens ProfileDrawer. */
  onRowClick?: (row: TRow) => void
  /** Empty state heading + body (per UI-SPEC Copywriting Contract per view). */
  emptyHeading: string
  emptyBody: string
  /** Error state copy (per UI-SPEC). */
  errorCopy: string
  /** Page size. Default 25. */
  pageSize?: number
  /**
   * Phase-1 list-screen treatment: render search + table inside a Tremor Card
   * (carded surface + --shadow-card, search with a leading icon, table without
   * its own border). Opt-in per screen so each adopts the pattern on its own
   * turn; the default (false) path is byte-identical to the pre-uplift table.
   */
  inCard?: boolean
  /**
   * Opt-in row selection: renders a leading checkbox column with a select-all
   * header. Off by default so every other screen is unchanged. The parent owns
   * the selected set (by row id) and the toggle callbacks; AdminTable just draws
   * the checkboxes and reports toggles.
   */
  selectable?: boolean
  selectedIds?: Set<string>
  onToggleRow?: (row: TRow) => void
  /** Toggle every currently-loaded row (select-all header). Receives the page's rows. */
  onToggleAll?: (rows: TRow[]) => void
  /** Row id to visually highlight (keyboard-triage cursor). */
  highlightedId?: string
  /** Fires when the loaded rows change — lets a parent drive keyboard navigation. */
  onRowsChange?: (rows: TRow[]) => void
  /** Load status, for a parent that derives figures from the rows (AD2): until it is
   *  'ready', an empty `rows` means "not known yet", not zero. */
  onStatusChange?: (status: 'loading' | 'error' | 'ready') => void
}

/**
 * The row's keyboard path, shared by every list screen with a drill-down.
 *
 * A row whose only affordance is the <tr> onClick cannot be reached without a
 * mouse, which left the drawer — the sole place to suspend an account or read a
 * captured post — unreachable for a keyboard or screen-reader admin (wave-6
 * W6-shell-01). Putting role and tabIndex on the <tr> is not the fix: the rows
 * already carry their own controls, and nesting an interactive element inside an
 * interactive row is invalid. So the action lives on a real button in the row's
 * primary cell instead.
 *
 * Stops propagation because Enter fires a click: without it one keypress would
 * bubble through the cell and row handlers and open the drawer three times.
 *
 * `label` names the control when the visible text can be a placeholder dash, or
 * when the target is not the row's own subject (Jobs opens the employer).
 */
export function RowOpenButton({
  onClick,
  label,
  children,
}: {
  onClick: () => void
  label?: string
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
      className="focus-visible:outline-brand rounded-8 cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      {children}
    </button>
  )
}

// Admin table scroll region (AD3): focus ring and edge-shade scroll cue.
const SCROLL_FOCUS =
  'focus-visible:outline-brand focus-visible:outline-2 focus-visible:outline-offset-2'
const SHADE = 'color-mix(in srgb, var(--color-text) 14%, transparent)'
const SCROLL_CUE = [
  'linear-gradient(to right, var(--color-surface) 30%, transparent) left / 40px 100% no-repeat local',
  'linear-gradient(to left, var(--color-surface) 30%, transparent) right / 40px 100% no-repeat local',
  `radial-gradient(farthest-side at 0 50%, ${SHADE}, transparent) left / 14px 100% no-repeat scroll`,
  // The colour rides on the last layer so the style is one shorthand, never mixed with a longhand.
  `radial-gradient(farthest-side at 100% 50%, ${SHADE}, transparent) right / 14px 100% no-repeat scroll var(--color-surface)`,
].join(', ')

/**
 * AdminTable — generic shell for /admin/* list views.
 *
 * Composes Input (search, 300ms debounce per UI-SPEC §"Table search") + Pagination
 * + a 52px-row-height styled table (UI-SPEC §"Component Dimensions"). Calls one of the
 * paginated admin_list_* SECURITY DEFINER RPCs and projects {rows, total} into the table.
 *
 * Clicking a row fires onRowClick(row) — typically opens <ProfileDrawer/>. That
 * click is a convenience; the keyboard path is <RowOpenButton/> in the row's
 * primary cell, which every screen with a drill-down must render.
 */
export function AdminTable<TRow extends Record<string, unknown>>({
  rpc,
  searchable = true,
  paginated = true,
  searchPlaceholder = 'Search…',
  columns,
  defaultSort,
  extraArgs,
  toolbar,
  renderRow,
  onRowClick,
  emptyHeading,
  emptyBody,
  errorCopy,
  pageSize = 25,
  inCard = false,
  selectable = false,
  selectedIds,
  onToggleRow,
  onToggleAll,
  highlightedId,
  onRowsChange,
  onStatusChange,
}: AdminTableProps<TRow>) {
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [sort, setSort] = useState<{ key: string; dir: SortDir } | null>(defaultSort ?? null)
  const [page, setPage] = useState(1)
  const [rows, setRows] = useState<TRow[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [failure, setFailure] = useState<Failure>(null)

  // 300ms debounce per UI-SPEC §"Table search"
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search)
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  // Serialize extraArgs so the load effect re-runs on value change, not on the
  // new object identity the parent passes each render.
  const extraArgsKey = JSON.stringify(extraArgs ?? {})
  // Reset to page 1 when the filter changes (mirrors the search/sort lifecycle).
  useEffect(() => {
    setPage(1)
  }, [extraArgsKey])

  const offset = (page - 1) * pageSize

  const load = useCallback(async () => {
    setLoading(true)
    setFailure(null)
    try {
      const args: Record<string, unknown> = {}
      if (paginated) {
        args.p_limit = pageSize
        args.p_offset = offset
      }
      if (searchable) args.p_search = debouncedSearch || null
      // Server-side sort: the RPC validates p_sort against its own allowlist, so
      // an off-list value can't reach the ORDER BY. Only sent when a sort is set
      // (sortable tables), keeping every other screen's RPC call unchanged.
      if (sort) {
        args.p_sort = sort.key
        args.p_dir = sort.dir
      }
      // Caller-supplied filter args (e.g. p_source). RPC validates them.
      if (extraArgs) Object.assign(args, extraArgs)
      // Supabase generated types treat rpc names as a literal union; the admin_list_*
      // and admin_skill_coverage functions all return jsonb {rows, total}.
      // Type-asserting via `as never` keeps tsc happy without weakening the
      // AdminListRpc union upstream.
      const { data, error } = await supabase.rpc(rpc as never, args as never)
      if (error) {
        // Single error signal: the inline block below. (Previously also fired a
        // toast — double-signalling the same failure. UI-SPEC: one.)
        console.error(`AdminTable: ${rpc} failed`, error)
        // docs/DESIGN.md §5: the server refusing on role is the Unauthorised
        // state, not an error. Surfacing _admin_gate()'s raise as errorCopy
        // ("Couldn't load employers") told the user a lie about what happened.
        setFailure(isAuthFailure(error) ? 'unauthorised' : 'error')
        return
      }
      const payload = data as { rows?: TRow[]; total?: number } | null
      setRows(payload?.rows ?? [])
      setTotal(payload?.total ?? 0)
    } finally {
      setLoading(false)
    }
    // errorCopy was a dep from when this fired a toast; nothing in here reads it now.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- extraArgsKey is the stable serialization of extraArgs
  }, [rpc, debouncedSearch, sort, extraArgsKey, offset, pageSize, searchable, paginated])

  useEffect(() => {
    void load()
  }, [load])

  // Notify the parent of the loaded rows so it can drive keyboard navigation.
  // Depends on `rows` only; onRowsChange is a notify callback, not a trigger.
  useEffect(() => {
    onRowsChange?.(rows)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows])

  useEffect(() => {
    onStatusChange?.(loading ? 'loading' : failure ? 'error' : 'ready')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, failure])

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total, pageSize])

  // Click a sortable header: flip direction if already active, else sort by it
  // ascending. Either way jump back to page 1 so the new top-of-queue is shown.
  const toggleSort = useCallback((key: string) => {
    setSort((prev) =>
      prev?.key === key ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' },
    )
    setPage(1)
  }, [])

  const searchField = searchable ? (
    inCard ? (
      <div className="relative">
        <Search
          size={16}
          className="text-text-subtle pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
        />
        <Input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={searchPlaceholder}
          aria-label={searchPlaceholder}
          className="pl-9"
        />
      </div>
    ) : (
      <Input
        type="text"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder={searchPlaceholder}
        aria-label={searchPlaceholder}
      />
    )
  ) : null

  const rowId = (row: TRow, idx: number) =>
    (row.id as string | undefined) ?? (row.user_id as string | undefined) ?? String(idx)
  const allSelected =
    selectable && rows.length > 0 && rows.every((r, i) => selectedIds?.has(rowId(r, i)))

  const tableEl = (
    // min-w (AD3): below it the scroll region pans instead of crushing every column to
    // word fragments at 390. A table wider than the viewport still scrolls past it.
    <table className="w-full min-w-[640px]" style={{ fontVariantNumeric: 'tabular-nums' }}>
      <thead>
        <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
          {selectable && (
            <th className="w-10 px-4 py-3" onClick={(e) => e.stopPropagation()}>
              <Checkbox
                checked={allSelected}
                onCheckedChange={() => onToggleAll?.(rows)}
                aria-label={allSelected ? 'Deselect all' : 'Select all'}
              />
            </th>
          )}
          {columns.map((c) => {
            const active = c.sortKey && sort?.key === c.sortKey
            const ariaSort = !c.sortKey
              ? undefined
              : active
                ? sort?.dir === 'asc'
                  ? 'ascending'
                  : 'descending'
                : 'none'
            return (
              <th
                key={c.key}
                aria-sort={ariaSort}
                className="text-micro text-text-subtle px-4 py-3 text-left font-medium uppercase"
                style={{ letterSpacing: '0.04em' }}
              >
                {c.sortKey ? (
                  <button
                    type="button"
                    onClick={() => toggleSort(c.sortKey!)}
                    className="hover:text-text focus-visible:outline-brand rounded-8 -my-2.5 inline-flex min-h-11 cursor-pointer items-center gap-1 uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
                    style={{ color: active ? 'var(--color-text)' : 'inherit' }}
                  >
                    {c.label}
                    {active ? (
                      sort?.dir === 'asc' ? (
                        <ArrowUp size={12} />
                      ) : (
                        <ArrowDown size={12} />
                      )
                    ) : (
                      <ChevronsUpDown size={12} className="opacity-40" />
                    )}
                  </button>
                ) : (
                  c.label
                )}
              </th>
            )
          })}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, idx) => {
          const rowKey = rowId(row, idx)
          const handleRowClick = () => onRowClick?.(row)
          return (
            <tr
              key={rowKey}
              // Pointer and hover only on rows that do something (W6-shell-10): Skills,
              // Placements and Documents rows are read-only and must not look clickable.
              className={
                onRowClick ? 'hover:bg-surface-hover cursor-pointer transition-colors' : undefined
              }
              style={{
                borderBottom: idx === rows.length - 1 ? 'none' : '1px solid var(--color-border)',
                height: '52px',
                backgroundColor:
                  highlightedId && rowKey === highlightedId ? 'var(--color-surface-2)' : undefined,
                boxShadow:
                  highlightedId && rowKey === highlightedId
                    ? 'inset 3px 0 0 var(--color-brand)'
                    : undefined,
              }}
              onClick={handleRowClick}
            >
              {selectable && (
                <td className="w-10 px-4" onClick={(e) => e.stopPropagation()}>
                  <Checkbox
                    checked={selectedIds?.has(rowKey) ?? false}
                    onCheckedChange={() => onToggleRow?.(row)}
                    aria-label="Select row"
                  />
                </td>
              )}
              {renderRow(row, handleRowClick, debouncedSearch)}
            </tr>
          )
        })}
      </tbody>
    </table>
  )

  // In a Card the Card is the surface (no table border). Inset (px-4) so header +
  // rows + hover highlight breathe off the card walls; pt-2 gives air below the
  // search field. Bordered otherwise. Skeleton and table share this wrapper so the
  // load → loaded transition doesn't shift the layout.
  //
  // tabIndex on the scroll container: a region that scrolls must be reachable by
  // keyboard, or a keyboard-only user cannot pan the table sideways at all. Caught
  // by axe (`scrollable-region-focusable`, serious) at 360px the first time the
  // admin portal was ever included in the a11y sweep.
  //
  // Only when settled — the skeleton is aria-hidden, and a tab stop wrapping
  // aria-hidden content announces nothing, which is the defect this pass removed
  // from the chart.
  //
  // The scroll cue (AD3) is CSS only: `local` covers ride with the content and hide the
  // `scroll` edge shades whenever that edge is already reached, so a shade shows only on
  // a side that has more table behind it. No listener, no state, nothing at rest.
  const regionProps = (focusable: boolean) =>
    focusable
      ? {
          tabIndex: 0,
          role: 'region' as const,
          'aria-label': 'Table, scrolls sideways when narrow',
        }
      : {}
  const wrapTable = (inner: ReactNode, focusable = true) => (
    <div
      className={
        inCard
          ? `${SCROLL_FOCUS} overflow-x-auto px-4 pt-2`
          : `${SCROLL_FOCUS} rounded-8 overflow-x-auto border`
      }
      {...regionProps(focusable)}
      style={{
        ...(inCard ? {} : { borderColor: 'var(--color-border)' }),
        background: SCROLL_CUE,
      }}
    >
      {inner}
    </div>
  )

  // A search that matches nothing is not the same fact as a table that has
  // nothing in it, and the caller's static copy ("No employers yet") states the
  // second while the first is true. Nine screens passed a static string; only
  // AdminLeadsStaging computed its own. Handled here so all nine get it.
  const searching = debouncedSearch.length > 0
  const heading = searching ? `No matches for “${debouncedSearch}”` : emptyHeading
  const bodyCopy = searching
    ? 'No rows matched your search. Try a shorter or different term.'
    : emptyBody

  const body = loading ? (
    wrapTable(<TableSkeleton columns={columns} rows={Math.min(pageSize, 8)} />, false)
  ) : failure === 'unauthorised' ? (
    // §5 Unauthorised. Reachable even behind ProtectedRoute: a role can change
    // mid-session, and useAuth's 3s loadRole timeout can hold a stale role while
    // the server has already moved on. §5: the component may assume the server
    // refuses — it may never be the only thing refusing.
    <div role="alert" className="py-12 text-center">
      <div className="text-text text-base font-bold">Access denied</div>
      <div className="text-text-muted mx-auto mt-2 max-w-sm text-sm">
        Your account no longer has admin access to this data. If you were just signed in as an
        admin, your session may have changed — try again, or sign in again.
      </div>
      <Button variant="outline" className="mt-4" onClick={() => void load()}>
        Try again
      </Button>
    </div>
  ) : failure === 'error' ? (
    // §5 Error: say what failed AND what to do, through the one error idiom. The
    // heading was painted in the base danger hue, which the canon keeps for fills
    // (W6-shell-09); ErrorState uses the text-on-bg partner. Retry re-enters loading.
    <ErrorState message={errorCopy} onRetry={() => void load()} />
  ) : rows.length === 0 ? (
    // role=status: a screen reader hears the result of the search or the load, not
    // silence after "Loading". break-words: a pasted URL in the search box is echoed
    // here and would otherwise push past the card (W6-shell-18).
    <div role="status" className="py-12 text-center">
      <div className="text-text text-lg font-bold break-words">{heading}</div>
      <div className="text-text-muted mt-2 text-sm">{bodyCopy}</div>
      {searching && (
        <Button variant="outline" className="mt-4" onClick={() => setSearch('')}>
          Clear search
        </Button>
      )}
    </div>
  ) : (
    wrapTable(tableEl)
  )

  // Kept mounted through a reload once the page count is known. Unmounting it on
  // every page change made the control the user just clicked vanish and come
  // back — layout shift on resolve, which §5 forbids of the loading state.
  const pagination = totalPages > 1 && !failure && (
    <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
  )

  // Search + toolbar share one header row (search grows, toolbar sits right).
  const header =
    toolbar || searchField ? (
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        {searchField && <div className="flex-1">{searchField}</div>}
        {toolbar}
      </div>
    ) : null

  const content = (
    <>
      {header}
      {body}
      {pagination}
    </>
  )

  return inCard ? (
    <Card className="space-y-4">{content}</Card>
  ) : (
    <div className="space-y-4">{content}</div>
  )
}
