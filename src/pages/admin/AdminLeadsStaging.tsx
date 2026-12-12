import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import {
  ClipboardPaste,
  DollarSign,
  MapPin,
  ExternalLink,
  AlertTriangle,
} from 'lucide-react'
import { AdminTable, RowOpenButton } from '@/components/admin/AdminTable'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { LeadsWorklist } from '@/components/admin/LeadsWorklist'
import { DrawerShell, DrawerSection } from '@/components/admin/DrawerShell'
import { PasteCapture, inputCls } from '@/components/admin/PasteCapture'
import { ContactGlyphs, LeadContactCard, type LeadContact } from '@/components/admin/LeadContact'
import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Checkbox'
import { Dialog, DialogClose } from '@/components/ui/Dialog'
import { Tag } from '@/components/ui/Tag'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { supabase } from '@/lib/supabase'
import { NZ_REGIONS } from '@/lib/constants'
import {
  SOURCE_LABELS,
  captureAgeDays,
  captureAgeLabel,
  formatLeadName,
  highlightParts,
  isLikelyExpired,
  isStaleCapture,
  leadLocality,
  matchSnippet,
  regionLocalityLabel,
  sourceLabel,
} from '@/lib/leadDisplay'
import { Textarea } from '@/components/ui/Textarea'

/**
 * /admin/leads/staging — the approval queue (primary) with capture demoted
 * behind one button (Phase 28). The approval gate here IS the privacy
 * checkpoint: nothing reaches the live leads table except through
 * admin_lead_approve. Pasting FB posts is the most frequent GTM action, so the
 * "Capture / Paste post" button stays one obvious click away.
 */

interface StagingRow extends Record<string, unknown> {
  id: string
  created_at: string
  source: string
  source_ref: string | null
  raw_excerpt: string | null
  structured: {
    type?: string
    display_name?: string
    region?: string
    locality?: string | null // P-8 — populated by the GATE-2 lead-intake change
    role_or_category?: string
    contact?: LeadContact | null
    salary_text?: string | null
    summary?: string | null
    advertiser_name?: string | null
    is_recruiter?: boolean
    company_profile_url?: string | null
    // FB triage (Phase 1): lane computed in the Edge Fn; FB extract fields.
    lane?: 'a' | 'b'
    shed_type?: string | null
    herd_details?: string | null
    application_method?: string | null
    source_group?: string | null
    // Leads v2 segmentation (migration 061 backfill + lead-intake forward extraction).
    applications_close?: string | null // ISO date; drives the "Likely expired" badge.
    geo_scope?: 'nz' | 'intl' | 'unknown'
  }
  confidence: number
  missing_fields: string[]
  dedupe_status: 'unique' | 'suspect_duplicate' | 'exact_duplicate'
  dedupe_match_id: string | null
}

// PasteCapture, its image helpers and `inputCls` moved to
// components/admin/PasteCapture.tsx when the seeker queue arrived — one capture
// surface feeds both queues, because lead-intake classifies the type itself.

/** Manual field-by-field capture — the secondary path. */
function ManualCapture({ onCaptured }: { onCaptured: () => void }) {
  const [source, setSource] = useState('fb_manual_capture')
  const [type, setType] = useState<'employer' | 'seeker'>('employer')
  const [name, setName] = useState('')
  const [region, setRegion] = useState('')
  const [role, setRole] = useState('')
  const [contact, setContact] = useState('')
  const [sourceRef, setSourceRef] = useState('')
  const [rawText, setRawText] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function submit() {
    if (!name.trim()) {
      toast.error('Name / business is required')
      return
    }
    setSubmitting(true)
    const structured: Record<string, unknown> = {
      type,
      display_name: name.trim(),
      region: region || null,
      role_or_category: role.trim() || null,
      contact: contact.trim() ? { url: contact.trim() } : null,
    }
    const { data, error } = await supabase.rpc('admin_lead_capture', {
      p_source: source,
      p_source_ref: sourceRef.trim() || null,
      p_raw_excerpt: rawText.trim() || null,
      p_structured: structured,
    })
    setSubmitting(false)
    if (error) {
      toast.error(`Capture failed: ${error.message}`)
      return
    }
    const outcome = (data as { outcome?: string })?.outcome
    if (outcome === 'inserted') {
      toast.success('Captured — pending your approval in the queue')
      setName('')
      setRole('')
      setContact('')
      setSourceRef('')
      setRawText('')
      onCaptured()
    } else if (outcome === 'suppressed') {
      toast.warning('Refused: this lead is on the suppression list (previously opted out/rejected)')
    } else {
      toast.warning('Skipped: already exists as a lead or pending review')
    }
  }

  return (
    <DrawerSection label="Manual capture">
      <p className="text-label text-text-muted">
        You read it, you file it. Captures land in the queue — not the live pipeline — until you
        approve them.
      </p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <select
          aria-label="Source"
          className={inputCls}
          value={source}
          onChange={(e) => setSource(e.target.value)}
        >
          {Object.entries(SOURCE_LABELS).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
        <select
          aria-label="Lead type"
          className={inputCls}
          value={type}
          onChange={(e) => setType(e.target.value as 'employer' | 'seeker')}
        >
          <option value="employer">Employer</option>
          <option value="seeker">Seeker</option>
        </select>
        <input
          aria-label="Name or business (required)"
          aria-required="true"
          className={inputCls}
          placeholder="Name / business *"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <select
          aria-label="Region"
          className={inputCls}
          value={region}
          onChange={(e) => setRegion(e.target.value)}
        >
          <option value="">Region…</option>
          {NZ_REGIONS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        <input
          aria-label="Role or category"
          className={inputCls}
          placeholder="Role / category"
          value={role}
          onChange={(e) => setRole(e.target.value)}
        />
        <input
          aria-label="Public contact or profile URL"
          className={inputCls}
          placeholder="Public contact / profile URL"
          value={contact}
          onChange={(e) => setContact(e.target.value)}
        />
        <input
          aria-label="Post or listing permalink"
          className={`${inputCls} sm:col-span-2`}
          placeholder="Post / listing permalink"
          value={sourceRef}
          onChange={(e) => setSourceRef(e.target.value)}
        />
      </div>
      <Textarea
        aria-label="Raw post text"
        className="h-20"
        placeholder="Raw post text (optional context for review — purged with staging, never stored on the lead)"
        value={rawText}
        onChange={(e) => setRawText(e.target.value)}
      />
      <Button variant="outline" size="sm" pending={submitting} onClick={submit}>
        Capture lead
      </Button>
    </DrawerSection>
  )
}

/**
 * Compact lane badge for the staging row (T-1). Mirrors the drawer's semantics:
 * A = contactable (green), B = no contact → Outreach (blue). Unknown → muted dash.
 * Full meaning sits in the title; the column stays narrow to honour T-3's no-wrap.
 */
function LaneTag({ lane }: { lane?: 'a' | 'b' }) {
  if (lane === 'a')
    return (
      <Tag variant="green" title="Lane A · contactable">
        A
      </Tag>
    )
  if (lane === 'b')
    return (
      <Tag variant="blue" title="Lane B · no contact → Outreach">
        B
      </Tag>
    )
  // Unknown lane said in words (W6-leads-staging-06): harvested rows carry no lane, and
  // a blank on every row left a sortable column of whitespace. Not a dash, which
  // reads as a failed load.
  return <span className="text-label text-text-muted whitespace-nowrap">Not set</span>
}

/** Detail rows: small uppercase label + value (replaces emoji-prefixed fields). */
function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="text-label flex gap-2">
      <span className="text-text-muted w-14 shrink-0 font-medium">{label}</span>
      <span className="text-text">{children}</span>
    </div>
  )
}

function StagingDrawer({
  row,
  acting,
  onAct,
  onClose,
}: {
  row: StagingRow
  acting: boolean
  onAct: (kind: 'approve' | 'reject' | 'reject_suppress') => void
  onClose: () => void
}) {
  const s = row.structured
  const locality = leadLocality(s)
  const hasDetailFields = s.shed_type || s.herd_details || s.application_method || s.source_group

  return (
    <DrawerShell
      label="Lead"
      onClose={onClose}
      footer={
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button
            variant="ghost"
            size="sm"
            disabled={acting}
            onClick={() => onAct('reject_suppress')}
          >
            Reject + suppress
          </Button>
          <Button variant="outline" size="sm" disabled={acting} onClick={() => onAct('reject')}>
            Reject
          </Button>
          <Button variant="primary" size="sm" pending={acting} onClick={() => onAct('approve')}>
            Approve
          </Button>
        </div>
      }
    >
      {/* Header */}
      <div className="space-y-2">
        <h2 className="text-text text-[20px] leading-7 font-bold" title={s.display_name ?? ''}>
          {formatLeadName(s.display_name)}
        </h2>
        <div className="text-label text-text-muted">
          {s.type === 'seeker' ? 'Seeker' : 'Employer'} · {sourceLabel(row.source)} · confidence{' '}
          {Math.round(row.confidence * 100)}%
        </div>
        {(s.region || locality) && (
          <div className="text-label text-text-muted flex items-center gap-1.5">
            <MapPin size={14} aria-hidden="true" />
            {regionLocalityLabel(s)}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {s.lane === 'b' ? (
            <Tag variant="blue">Lane B · no contact → Outreach</Tag>
          ) : s.lane === 'a' ? (
            <Tag variant="green">Lane A · contactable</Tag>
          ) : null}
          {s.is_recruiter && (
            <Tag variant="grey">
              Recruiter-placed{s.advertiser_name ? ` · ${s.advertiser_name}` : ''}
            </Tag>
          )}
          {row.dedupe_status === 'suspect_duplicate' && (
            <Tag variant="warn">Possible duplicate</Tag>
          )}
          {isLikelyExpired(s.applications_close) && (
            <Tag variant="warn" title={`Applications closed ${s.applications_close}`}>
              Likely expired
            </Tag>
          )}
          {isStaleCapture(row) && (
            <Tag
              variant="grey"
              title="The ad stated no closing date, so age of capture is the only staleness signal there is."
            >
              Captured {captureAgeLabel(captureAgeDays(row.created_at))} ago
            </Tag>
          )}
          {s.geo_scope === 'intl' && <Tag variant="grey">International</Tag>}
        </div>
      </div>

      {/* Role + salary */}
      {(s.role_or_category || s.salary_text) && (
        <DrawerSection label="Role">
          {s.role_or_category && (
            <div className="text-text text-[14px] font-medium">
              {s.role_or_category}
            </div>
          )}
          {s.salary_text && (
            <div className="text-label text-text-muted flex items-center gap-1.5">
              <DollarSign size={14} aria-hidden="true" />
              {s.salary_text}
            </div>
          )}
        </DrawerSection>
      )}

      {/* FB extract fields */}
      {hasDetailFields && (
        <DrawerSection label="Details">
          {s.shed_type && <DetailRow label="Shed">{s.shed_type}</DetailRow>}
          {s.herd_details && <DetailRow label="Herd">{s.herd_details}</DetailRow>}
          {s.application_method && <DetailRow label="Apply">{s.application_method}</DetailRow>}
          {s.source_group && <DetailRow label="Group">{s.source_group}</DetailRow>}
        </DrawerSection>
      )}

      {/* Contact — the work-the-lead target */}
      <DrawerSection label="Contact">
        <LeadContactCard contact={s.contact} />
        {s.company_profile_url && (
          <a
            className="text-brand-hover text-label focus-visible:outline-brand inline-flex min-h-11 items-center gap-1 underline focus-visible:outline-2 focus-visible:outline-offset-2"
            href={s.company_profile_url}
            target="_blank"
            rel="noreferrer"
          >
            Employer profile <ExternalLink size={13} aria-hidden="true" />
          </a>
        )}
      </DrawerSection>

      {/* Summary / notes */}
      {(s.summary ||
        row.missing_fields.length > 0 ||
        row.dedupe_status === 'suspect_duplicate') && (
        <DrawerSection label="Notes">
          {s.summary && (
            <p className="text-label text-text-muted leading-5">
              {s.summary}
            </p>
          )}
          {row.dedupe_status === 'suspect_duplicate' && (
            <p className="text-warn-text-on-bg text-label flex items-start gap-1.5">
              <AlertTriangle size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
              Possible duplicate of another captured lead — approve only if genuinely distinct.
            </p>
          )}
          {row.missing_fields.length > 0 && (
            <p className="text-label text-text-muted">
              Missing: {row.missing_fields.join(', ').replace(/_/g, ' ')}
            </p>
          )}
        </DrawerSection>
      )}

      {/* Raw post */}
      {row.raw_excerpt && (
        <DrawerSection label="Original post">
          <p
            className="bg-surface-2 text-label text-text-muted max-h-40 overflow-y-auto rounded-8 p-3 leading-5 whitespace-pre-wrap"
          >
            {row.raw_excerpt}
          </p>
        </DrawerSection>
      )}
    </DrawerShell>
  )
}

type SourceFilter = 'mine' | 'harvested' | 'all'
type BulkKind = 'approve' | 'reject' | 'reject_suppress'

// The operator can switch the single-key shortcuts off (WCAG 2.1.4). Kept in the
// browser, not the account: it is a per-device preference, like a font size.
const SHORTCUTS_KEY = 'tf-admin-staging-shortcuts'
function readShortcutsOn(): boolean {
  try {
    return localStorage.getItem(SHORTCUTS_KEY) !== 'off'
  } catch {
    return true
  }
}
// Leads v2: NZ + unknown are the actionable queue; intl is parked for future
// expansion. 'nz_unknown' is the default so overseas listings don't clutter it.
type GeoFilter = 'nz_unknown' | 'intl' | 'all'

export function AdminLeadsStaging() {
  const [selected, setSelected] = useState<StagingRow | null>(null)
  const [capturing, setCapturing] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const [acting, setActing] = useState(false)
  // Default to MY hand-captures — the work the founder chases — not the harvested
  // wall. (T-2; the RPC defaults to 'all', so this front-end default is what makes
  // "Mine" the morning view.)
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('mine')
  // Leads v2 segmentation. Default: NZ + unknown, expired shown (badged, not hidden).
  const [geoFilter, setGeoFilter] = useState<GeoFilter>('nz_unknown')
  const [hideExpired, setHideExpired] = useState(false)
  // Bulk selection (by staging id) for one-click approve/reject of a batch.
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [bulkActing, setBulkActing] = useState(false)
  // A bulk action waits on this confirm (W6-leads-staging-02): a batch approve or
  // reject used to run on one click with no way back.
  const [confirmBulk, setConfirmBulk] = useState<BulkKind | null>(null)
  const [shortcutsOn, setShortcutsOn] = useState(readShortcutsOn)
  // Keyboard triage: a cursor over the loaded rows (j/k move, e open, x select) so a
  // backlog is navigable without the mouse. Approve and reject are deliberately NOT
  // keys (W6-leads-staging-01): they cannot be undone, so they take a button press.
  const [rows, setRows] = useState<StagingRow[]>([])
  const [cursor, setCursor] = useState(-1)
  const highlightedId = cursor >= 0 ? rows[cursor]?.id : undefined

  const clearSelection = () => setSelectedIds(new Set())
  const bumpRefresh = () => {
    clearSelection()
    setRefreshKey((k) => k + 1)
  }

  function toggleRow(row: StagingRow) {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(row.id)) next.delete(row.id)
      else next.add(row.id)
      return next
    })
  }
  function toggleAll(rows: StagingRow[]) {
    setSelectedIds((prev) => {
      const allOn = rows.length > 0 && rows.every((r) => prev.has(r.id))
      const next = new Set(prev)
      for (const r of rows) {
        if (allOn) next.delete(r.id)
        else next.add(r.id)
      }
      return next
    })
  }

  async function bulkAct(kind: BulkKind) {
    const ids = [...selectedIds]
    if (ids.length === 0) return
    setBulkActing(true)
    const { data, error } =
      kind === 'approve'
        ? await supabase.rpc('admin_lead_bulk_approve', { p_ids: ids })
        : await supabase.rpc('admin_lead_bulk_reject', {
            p_ids: ids,
            p_suppress: kind === 'reject_suppress',
          })
    setBulkActing(false)
    setConfirmBulk(null)
    if (error) {
      toast.error(`Bulk action failed: ${error.message}`)
      return
    }
    const n =
      (data as { approved?: number; rejected?: number })?.approved ??
      (data as { rejected?: number })?.rejected ??
      0
    toast.success(
      kind === 'approve'
        ? `Approved ${n} into the pipeline`
        : kind === 'reject_suppress'
          ? `Rejected + suppressed ${n}`
          : `Rejected ${n}`,
    )
    bumpRefresh()
  }

  // Filter-aware empty state. With Mine as the default, a quiet morning shows the
  // "mine" slice empty — which must NOT read as "the whole queue is empty" when
  // harvested rows are still sitting under Harvested/All.
  const emptyCopy = {
    mine: {
      heading: 'No hand-captured leads waiting',
      body: 'Your captures land here for approval. Switch to Harvested or All to see collected leads, or use Capture / Paste post to add one.',
    },
    harvested: {
      heading: 'No harvested leads waiting',
      body: 'Harvested listings (e.g. NZ Farming Jobs) appear here. Switch to Mine or All to see the rest.',
    },
    all: {
      heading: 'Staging queue is empty',
      body: 'Captured and collected leads appear here for your approval. Use Capture / Paste post to add some.',
    },
  }[sourceFilter]

  async function act(kind: 'approve' | 'reject' | 'reject_suppress') {
    if (!selected) return
    setActing(true)
    const { error } =
      kind === 'approve'
        ? await supabase.rpc('admin_lead_approve', { p_staging_id: selected.id, p_notes: null })
        : await supabase.rpc('admin_lead_reject', {
            p_staging_id: selected.id,
            p_suppress: kind === 'reject_suppress',
            p_reason: null,
          })
    setActing(false)
    if (error) {
      toast.error(`Action failed: ${error.message}`)
      return
    }
    toast.success(
      kind === 'approve'
        ? 'Approved — now in the leads pipeline'
        : kind === 'reject_suppress'
          ? 'Rejected + suppressed — cannot be re-captured'
          : 'Rejected',
    )
    setSelected(null)
    bumpRefresh()
  }

  // Keep the cursor in range as the queue shrinks (after an approve/reject the
  // row leaves, so the same index now points at the next lead — free advance).
  // Bounded no-op when already in range → can't cascade (lint false positive).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCursor((c) => (c >= rows.length ? rows.length - 1 : c))
  }, [rows])

  // Keyboard triage: j/k move, e open, x select the cursor row. Live only while
  // focus is on the page itself or inside the table, never on a control (a key
  // typed into the search, a segmented control's arrows, a focused button), and
  // never with a drawer or confirm open. Arrow keys and Enter are not taken: the
  // page has to scroll and buttons have to press (W6-leads-staging-03).
  useEffect(() => {
    if (!shortcutsOn) return
    function onKey(e: KeyboardEvent) {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return
      if (capturing || selected || confirmBulk) return
      const t = e.target instanceof HTMLElement ? e.target : null
      const inTable = !!t?.closest('tbody') && !t.closest('[role="checkbox"], a')
      if (t && t !== document.body && !inTable) return
      if (rows.length === 0) return
      if (e.key === 'j') {
        e.preventDefault()
        setCursor((c) => Math.min(rows.length - 1, c + 1))
      } else if (e.key === 'k') {
        e.preventDefault()
        setCursor((c) => Math.max(0, c <= 0 ? 0 : c - 1))
      } else if (e.key === 'e' && cursor >= 0) {
        e.preventDefault()
        setSelected(rows[cursor])
      } else if (e.key === 'x' && cursor >= 0) {
        e.preventDefault()
        toggleRow(rows[cursor])
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selected, capturing, confirmBulk, rows, cursor, shortcutsOn])

  function toggleShortcuts() {
    const next = !shortcutsOn
    setShortcutsOn(next)
    try {
      localStorage.setItem(SHORTCUTS_KEY, next ? 'on' : 'off')
    } catch {
      // Private mode: the switch still holds for this visit.
    }
  }

  const bulkCopy: Record<BulkKind, { title: string; body: string; cta: string }> = {
    approve: {
      title: `Approve ${selectedIds.size} into the pipeline?`,
      body: 'They become live leads. To take one back out later, mark it dead on Leads.',
      cta: `Approve ${selectedIds.size}`,
    },
    reject: {
      title: `Reject ${selectedIds.size}?`,
      body: 'They leave the queue. This cannot be undone from the admin screens.',
      cta: `Reject ${selectedIds.size}`,
    },
    reject_suppress: {
      title: `Reject and suppress ${selectedIds.size}?`,
      body: 'They leave the queue and can never be captured again. This cannot be undone from the admin screens.',
      cta: `Reject and suppress ${selectedIds.size}`,
    },
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Leads"
        title="Employer staging"
        description="Nothing goes live until you approve it here."
        action={
          <Button
            variant="primary"
            size="sm"
            className="gap-1.5"
            onClick={() => setCapturing(true)}
          >
            <ClipboardPaste size={15} />
            Capture / Paste post
          </Button>
        }
      />

      <LeadsWorklist key={`worklist-${refreshKey}`} />

      <div className="text-label text-text-muted hidden items-center gap-2 md:flex">
        <span>
          {shortcutsOn
            ? 'Keyboard: j / k move · e open · x select. Approve and reject stay on the buttons.'
            : 'Keyboard shortcuts are off.'}
        </span>
        <button
          type="button"
          onClick={toggleShortcuts}
          aria-pressed={!shortcutsOn}
          className="text-brand-hover focus-visible:outline-brand inline-flex min-h-11 items-center rounded-8 px-1 font-medium underline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {shortcutsOn ? 'Turn off' : 'Turn on'}
        </button>
      </div>

      <AdminTable<StagingRow>
        key={refreshKey}
        rpc="admin_leads_staging_list"
        inCard
        searchable
        selectable
        selectedIds={selectedIds}
        onToggleRow={toggleRow}
        onToggleAll={toggleAll}
        highlightedId={highlightedId}
        onRowsChange={setRows}
        searchPlaceholder="Search staging by name, region, locality, source…"
        // p_type pins this queue to employers now that seeker rows share the table
        // (migration 082). Legacy rows have no `type` key and read as employer.
        extraArgs={{
          p_source: sourceFilter,
          p_geo: geoFilter,
          p_hide_expired: hideExpired,
          p_type: 'employer',
        }}
        toolbar={
          <div className="flex flex-wrap items-center gap-3">
            <SegmentedControl<SourceFilter>
              aria-label="Filter leads by source"
              value={sourceFilter}
              onChange={(v) => {
                setSourceFilter(v)
                clearSelection()
              }}
              options={[
                { value: 'mine', label: 'Mine' },
                { value: 'harvested', label: 'Harvested' },
                { value: 'all', label: 'All' },
              ]}
            />
            <SegmentedControl<GeoFilter>
              aria-label="Filter leads by location"
              value={geoFilter}
              onChange={(v) => {
                setGeoFilter(v)
                clearSelection()
              }}
              options={[
                { value: 'nz_unknown', label: 'NZ' },
                { value: 'intl', label: 'International' },
                { value: 'all', label: 'All' },
              ]}
            />
            <Checkbox
              id="staging-hide-expired"
              label="Hide expired"
              checked={hideExpired}
              onCheckedChange={(v) => {
                setHideExpired(v)
                clearSelection()
              }}
            />
          </div>
        }
        emptyHeading={emptyCopy.heading}
        emptyBody={emptyCopy.body}
        errorCopy="We could not load the staging queue."
        onRowClick={(row) => setSelected(row)}
        // T-1: triage the queue at a glance. Lane (was drawer-only) + Captured +
        // Confidence join the row, and the four triage dimensions are sortable
        // server-side (the queue spans pages, so a client sort would only order
        // the loaded slice). Added columns are narrow + nowrap to keep T-3's
        // no-wrap promise. Dedupe stays a glanceable inline Tag under the name.
        defaultSort={{ key: 'captured', dir: 'desc' }}
        columns={[
          { key: 'display_name', label: 'Name / business' },
          { key: 'lane', label: 'Lane', sortKey: 'lane' },
          { key: 'contact', label: 'Contact' },
          { key: 'region', label: 'Region · locality', sortKey: 'region' },
          { key: 'captured', label: 'Captured', sortKey: 'captured' },
          { key: 'confidence', label: 'Confidence', sortKey: 'confidence' },
          { key: 'source', label: 'Source' },
        ]}
        renderRow={(row, onClick, search) => {
          // P-10 — when the search matched hidden raw-post text (e.g. a locality
          // not shown in any column), surface why the row matched.
          const visible = `${row.structured.display_name ?? ''} ${row.structured.region ?? ''} ${regionLocalityLabel(row.structured)}`
          const snippet =
            search && !visible.toLowerCase().includes(search.toLowerCase().trim())
              ? matchSnippet(row.raw_excerpt, search)
              : null
          // Return cells only — AdminTable provides the <tr> (hover/click/height).
          return (
            <>
              <td className="px-4 text-sm font-medium">
                {/* AD1: the capped name and the wrapping chips keep this cell's min-content
                    under 340px, so a long name truncates instead of running into Lane. */}
                <div className="flex max-w-[340px] flex-wrap items-center gap-x-2 gap-y-1 py-1">
                  {/* The Tab path to the drawer (W6-shell-01); j/k/e is the fast path. */}
                  <RowOpenButton onClick={onClick}>
                    <span
                      className="block max-w-[300px] truncate"
                      title={row.structured.display_name ?? ''}
                    >
                      {formatLeadName(row.structured.display_name)}
                    </span>
                  </RowOpenButton>
                  {/* Only actionable dedupe signal stays glanceable; the rest is in the drawer. */}
                  {row.dedupe_status === 'suspect_duplicate' && (
                    <Tag variant="warn" className="shrink-0">
                      Possible duplicate
                    </Tag>
                  )}
                  {isLikelyExpired(row.structured.applications_close) && (
                    <Tag variant="warn" className="shrink-0">
                      Expired
                    </Tag>
                  )}
                  {isStaleCapture(row) && (
                    <Tag
                      variant="grey"
                      className="shrink-0"
                      title={`Captured ${captureAgeLabel(captureAgeDays(row.created_at))} ago; the ad stated no closing date`}
                    >
                      Stale
                    </Tag>
                  )}
                  {row.structured.geo_scope === 'intl' && (
                    <Tag variant="grey" className="shrink-0">
                      Intl
                    </Tag>
                  )}
                </div>
                {snippet && (
                  <div
                    className="text-label text-text-muted max-w-[340px] truncate font-normal"
                    title={row.raw_excerpt ?? ''}
                  >
                    matched:{' '}
                    {highlightParts(snippet, search).map((p, i) =>
                      p.match ? (
                        <strong key={i} className="text-text font-bold">
                          {p.text}
                        </strong>
                      ) : (
                        <span key={i}>{p.text}</span>
                      ),
                    )}
                  </div>
                )}
              </td>
              <td className="px-4">
                <LaneTag lane={row.structured.lane} />
              </td>
              <td className="px-4">
                <ContactGlyphs contact={row.structured.contact} />
              </td>
              <td className="text-label px-4 whitespace-nowrap">
                {regionLocalityLabel(row.structured)}
              </td>
              <td className="text-label text-text-muted px-4 whitespace-nowrap">
                {new Date(row.created_at).toLocaleDateString('en-NZ', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })}
              </td>
              <td className="text-label text-text-muted px-4 whitespace-nowrap">
                {Math.round(row.confidence * 100)}%
              </td>
              <td className="text-label px-4 whitespace-nowrap">{sourceLabel(row.source)}</td>
            </>
          )
        }}
      />

      {/* Bulk action bar — sticky, appears once rows are selected. Clears on action. */}
      {selectedIds.size > 0 && (
        <div className="border-border bg-surface sticky bottom-0 z-20 flex flex-wrap items-center gap-2 rounded-t-12 border-t px-4 py-3 shadow-lg">
          <span className="text-label text-text-muted" role="status">
            {selectedIds.size} selected
          </span>
          <Button variant="ghost" size="sm" onClick={clearSelection} disabled={bulkActing}>
            Clear
          </Button>
          <div className="flex-1" />
          <Button
            variant="ghost"
            size="sm"
            disabled={bulkActing}
            onClick={() => setConfirmBulk('reject_suppress')}
          >
            Reject + suppress
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={bulkActing}
            onClick={() => setConfirmBulk('reject')}
          >
            Reject
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={bulkActing}
            onClick={() => setConfirmBulk('approve')}
          >
            Approve {selectedIds.size}
          </Button>
        </div>
      )}

      <Dialog
        open={confirmBulk !== null}
        onOpenChange={(o) => !o && !bulkActing && setConfirmBulk(null)}
        tone={confirmBulk === 'approve' ? 'default' : 'destructive'}
        size="sm"
        title={confirmBulk ? bulkCopy[confirmBulk].title : ''}
        description={confirmBulk ? bulkCopy[confirmBulk].body : undefined}
        footer={
          <>
            <DialogClose asChild>
              <Button variant="outline" size="md" disabled={bulkActing}>
                Cancel
              </Button>
            </DialogClose>
            <Button
              variant="primary"
              size="md"
              pending={bulkActing}
              onClick={() => confirmBulk && void bulkAct(confirmBulk)}
              className={
                confirmBulk && confirmBulk !== 'approve'
                  ? 'bg-danger hover:bg-danger-text-on-bg'
                  : undefined
              }
            >
              {confirmBulk ? bulkCopy[confirmBulk].cta : ''}
            </Button>
          </>
        }
      />

      {capturing && (
        <DrawerShell label="Capture lead" onClose={() => setCapturing(false)}>
          <PasteCapture onCaptured={bumpRefresh} />
          <ManualCapture onCaptured={bumpRefresh} />
        </DrawerShell>
      )}

      {selected && (
        <StagingDrawer
          row={selected}
          acting={acting}
          onAct={act}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  )
}
