import { useState } from 'react'
import { DollarSign } from 'lucide-react'
import { toast } from 'sonner'
import { AdminTable, RowOpenButton } from '@/components/admin/AdminTable'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { LeadsFunnel } from '@/components/admin/LeadsFunnel'
import { DrawerShell, DrawerSection } from '@/components/admin/DrawerShell'
import { ContactGlyphs, LeadContactCard, type LeadContact } from '@/components/admin/LeadContact'
import { Tag } from '@/components/ui/Tag'
import { Button } from '@/components/ui/Button'
import { supabase } from '@/lib/supabase'
import { sourceLabel } from '@/lib/leadDisplay'
import { Textarea } from '@/components/ui/Textarea'

/**
 * /admin/leads — the pipeline view (L0, PHASE-LEADS-DESIGN §6).
 * Two axes (design 2026-06-16): status = lifecycle (new/contacted/onboarded/dead
 * /follow_up); category = classification (domestic/overseas). Park-with-reason-
 * and-when via admin_lead_categorise. Conversion linking (L4) unchanged.
 *
 * v2: folded into the shared admin design system — DrawerShell detail (was an
 * inline border-2 panel), Tag/Button instead of emoji + bare buttons, cells-only
 * rows inside a carded AdminTable — so it matches Staging/Outreach.
 */

interface LeadRow extends Record<string, unknown> {
  id: string
  created_at: string
  type: 'employer' | 'seeker'
  display_name: string
  region: string | null
  role_or_category: string | null
  source: string
  source_ref: string | null
  contact: LeadContact | null
  notes: string | null
  status: 'new' | 'contacted' | 'onboarded' | 'dead' | 'follow_up'
  status_changed_at: string
  converted_user_id: string | null
  category: 'domestic' | 'overseas'
  follow_up_date: string | null
  salary_text: string | null
  summary: string | null
  advertiser_name: string | null
  is_recruiter: boolean
  // Lane-A outreach (migration 064)
  drafted_email: { subject: string; body: string } | null
  draft_model: string | null
  contacted_at: string | null
}

const inputCls =
  'border-border bg-surface rounded-8 border px-2 min-h-11 text-sm focus:border-brand focus-visible:outline-brand focus-visible:outline-2 focus-visible:outline-offset-2'

// Words, not slugs (W6-leads-01). Status is a pill here as on every other admin
// screen; the variant follows the lifecycle, not alarm (dead is an ending, red).
const STATUS_TAG: Record<LeadRow['status'], { label: string; variant: 'grey' | 'blue' | 'warn' | 'green' | 'red' }> = {
  new: { label: 'New', variant: 'grey' },
  contacted: { label: 'Contacted', variant: 'blue' },
  follow_up: { label: 'Follow-up', variant: 'warn' },
  onboarded: { label: 'Onboarded', variant: 'green' },
  dead: { label: 'Dead', variant: 'red' },
}
const statusLabel = (s: LeadRow['status']) => STATUS_TAG[s]?.label ?? s
const TYPE_LABEL: Record<LeadRow['type'], string> = { employer: 'Employer', seeker: 'Seeker' }
const MATCH_LABEL: Record<Suggestion['match'], string> = { email: 'email match', farm_name: 'farm name match' }

// Quick lifecycle buttons. follow_up is set via the categorise form (it needs a
// date), so it's not a one-click button here.
const STATUSES: LeadRow['status'][] = ['new', 'contacted', 'onboarded', 'dead']

interface Suggestion {
  lead_id: string
  candidate_user_id: string
  candidate_email: string
  match: 'email' | 'farm_name'
}

/**
 * Audit F-21 — record that a lead asked not to be contacted.
 *
 * `lead_suppression` had exactly one writer, `admin_lead_reject`, which needs a *staging*
 * row. Once a lead was promoted there was no control at all, so the procedure in
 * `docs/OUTREACH-EMAIL.md:52` was not executable and anyone replying "stop" could be
 * re-surfaced by the next harvest.
 *
 * Two-step confirm because it is irreversible from this screen and it deliberately does two
 * things: writes the suppression AND marks the lead dead.
 */
function OptOutControl({ lead, onSuppressed }: { lead: LeadRow; onSuppressed: () => void }) {
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)

  async function suppress() {
    setBusy(true)
    try {
      const { error } = await supabase.rpc('admin_lead_suppress', {
        p_lead_id: lead.id,
        p_reason: 'opted_out',
      })
      if (error) {
        toast.error(`Failed: ${error.message}`)
        return
      }
      toast.success('Opt-out recorded — they will not be re-surfaced')
      onSuppressed()
    } finally {
      setBusy(false)
    }
  }

  return (
    <DrawerSection label="Opt-out">
      {!confirming ? (
        <div className="space-y-2">
          <p className="text-label text-text-muted leading-5">
            Use this when they have asked not to be contacted. Records the opt-out against the
            name so a future harvest cannot re-surface them, and marks the lead dead.
          </p>
          <Button variant="outline" size="sm" onClick={() => setConfirming(true)}>
            Record opt-out
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-label text-text-muted leading-5">
            Suppress <span className="font-bold">{lead.display_name}</span>? This cannot be
            undone from here.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" pending={busy} onClick={suppress}>
              Confirm opt-out
            </Button>
            <Button variant="outline" size="sm" disabled={busy} onClick={() => setConfirming(false)}>
              Cancel
            </Button>
          </div>
        </div>
      )}
    </DrawerSection>
  )
}

/**
 * Park-with-reason-and-when. One gate-guarded call (admin_lead_categorise) sets
 * category + follow-up date + notes; entering a follow-up date parks the lead
 * (status='follow_up'); clearing it wipes the date. Mounted with key={lead.id}
 * so its state resets per selection — no useEffect.
 */
function CategoriseForm({ lead, onSaved }: { lead: LeadRow; onSaved: () => void }) {
  const [category, setCategory] = useState<LeadRow['category']>(lead.category)
  const [followUp, setFollowUp] = useState(lead.follow_up_date ?? '')
  const [notes, setNotes] = useState(lead.notes ?? '')
  const [saving, setSaving] = useState(false)

  async function save() {
    setSaving(true)
    const clearing = !followUp && !!lead.follow_up_date
    const { error } = await supabase.rpc('admin_lead_categorise', {
      p_lead_id: lead.id,
      p_status: followUp ? 'follow_up' : null, // a follow-up date parks the lead
      p_category: category,
      p_follow_up_date: followUp || null,
      p_notes: notes.trim() || null,
      p_clear_follow_up_date: clearing,
    })
    setSaving(false)
    if (error) {
      toast.error(`Save failed: ${error.message}`)
      return
    }
    toast.success('Lead updated')
    onSaved()
  }

  return (
    <DrawerSection label="Park / categorise">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <label className="flex items-center gap-1.5">
          Category
          <select
            className={inputCls}
            value={category}
            onChange={(e) => setCategory(e.target.value as LeadRow['category'])}
          >
            <option value="domestic">Domestic</option>
            <option value="overseas">Overseas</option>
          </select>
        </label>
        <label className="flex items-center gap-1.5">
          Follow-up
          <input
            type="date"
            className={inputCls}
            value={followUp}
            onChange={(e) => setFollowUp(e.target.value)}
          />
        </label>
        {followUp && (
          <span className="text-label text-text-muted">
            Saving parks it as <span className="font-bold">Follow-up</span>
          </span>
        )}
      </div>
      <Textarea
        aria-label="Parking notes"
        className="mt-2 h-16"
        placeholder="Notes — why parked / context for when you pick this up"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
      />
      <Button size="sm" pending={saving} onClick={save} className="mt-2">
        Save categorisation
      </Button>
    </DrawerSection>
  )
}

/**
 * Lane-A outreach loop (v2 #1): draft → edit → copy/open → mark contacted, for
 * leads that carry a contact email. Mirrors Lane B's send loop. Keyed by lead id
 * so state resets per selection.
 */
function DraftOutreach({ lead, onContacted }: { lead: LeadRow; onContacted: () => void }) {
  const email = lead.contact?.email
  const [draft, setDraft] = useState<{ subject: string; body: string } | null>(
    lead.drafted_email ?? null,
  )
  const [busy, setBusy] = useState(false)
  const [saving, setSaving] = useState(false)
  const [marking, setMarking] = useState(false)

  if (!email) return null // Lane A only — no email means Lane B / the outreach queue.

  async function generate() {
    setBusy(true)
    const { data, error } = await supabase.functions.invoke('lead-draft-email', {
      body: { lead_id: lead.id },
    })
    setBusy(false)
    if (error) {
      toast.error(`Draft failed: ${error.message}`)
      return
    }
    const d = data as { subject: string; body: string; model: string }
    setDraft({ subject: d.subject, body: d.body })
    toast.success(`Drafted (${d.model})`)
  }

  async function save() {
    if (!draft) return
    setSaving(true)
    const { error } = await supabase.rpc('admin_lead_save_draft', {
      p_lead_id: lead.id,
      p_draft: draft,
    })
    setSaving(false)
    if (error) {
      toast.error(`Save failed: ${error.message}`)
      return
    }
    toast.success('Draft saved')
  }

  // W6-leads-02: the body rides the clipboard, not the URL. A long draft in a
  // mailto: gets cut off by the mail client, and window.open(mailto) could leave
  // a blank tab behind. Only if the copy fails does the body go in the URL.
  // This opens the operator's own mail client; nothing is sent from here.
  async function copyOpen() {
    if (!draft) return
    let copied = false
    try {
      await navigator.clipboard.writeText(draft.body)
      copied = true
    } catch {
      copied = false
    }
    const body = copied ? '' : `&body=${encodeURIComponent(draft.body)}`
    window.location.href = `mailto:${email}?subject=${encodeURIComponent(draft.subject)}${body}`
    if (copied) toast.success('Body copied. Paste it into the email that just opened.')
    else toast.warning('Could not copy the body, so it went into the email. Check it arrived whole.')
  }

  async function markContacted() {
    setMarking(true)
    const { error } = await supabase.rpc('admin_lead_mark_contacted', { p_lead_id: lead.id })
    setMarking(false)
    if (error) {
      toast.error(`Failed: ${error.message}`)
      return
    }
    toast.success('Marked contacted')
    onContacted()
  }

  return (
    <DrawerSection label="Outreach email">
      {lead.contacted_at && (
        <Tag variant="green">
          Contacted {new Date(lead.contacted_at).toLocaleDateString('en-NZ')}
        </Tag>
      )}
      {!draft ? (
        <Button variant="outline" size="sm" pending={busy} onClick={generate}>
          Draft email
        </Button>
      ) : (
        <div className="space-y-2">
          <input
            className={`${inputCls} w-full`}
            value={draft.subject}
            onChange={(e) => setDraft({ ...draft, subject: e.target.value })}
            placeholder="Subject"
            aria-label="Email subject"
          />
          <Textarea
            aria-label="Email body"
            className="h-48"
            value={draft.body}
            onChange={(e) => setDraft({ ...draft, body: e.target.value })}
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" size="sm" onClick={() => void copyOpen()}>
              Copy &amp; open email
            </Button>
            <Button variant="outline" size="sm" pending={saving} onClick={save}>
              Save draft
            </Button>
            <Button variant="ghost" size="sm" pending={busy} onClick={generate}>
              Redraft
            </Button>
            <Button variant="ghost" size="sm" pending={marking} onClick={markContacted}>
              Mark contacted
            </Button>
          </div>
        </div>
      )}
    </DrawerSection>
  )
}

function LeadDrawer({
  lead,
  suggestions,
  onClose,
  onSetStatus,
  onLoadSuggestions,
  onLinkUser,
  onSaved,
}: {
  lead: LeadRow
  suggestions: Suggestion[] | null
  onClose: () => void
  onSetStatus: (s: LeadRow['status']) => void
  onLoadSuggestions: (leadId: string) => void
  onLinkUser: (userId: string) => void
  onSaved: () => void
}) {
  return (
    <DrawerShell label="Lead" onClose={onClose}>
      {/* Header */}
      <div className="space-y-2">
        <h2 className="text-text text-[20px] leading-7 font-bold break-words" title={lead.display_name}>
          {lead.display_name}
        </h2>
        <div className="text-label text-text-muted flex flex-wrap items-center gap-1.5">
          {TYPE_LABEL[lead.type] ?? lead.type} · {lead.region ?? 'No region'} · {sourceLabel(lead.source)}
          <Tag variant={STATUS_TAG[lead.status]?.variant ?? 'grey'}>{statusLabel(lead.status)}</Tag>
        </div>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {lead.category === 'overseas' && <Tag variant="grey">Overseas</Tag>}
          {lead.is_recruiter && (
            <Tag variant="grey" title={lead.advertiser_name ?? 'agency-placed'}>
              Recruiter-placed{lead.advertiser_name ? ` · ${lead.advertiser_name}` : ''}
            </Tag>
          )}
          {lead.status === 'follow_up' && lead.follow_up_date && (
            <Tag variant="blue">Follow-up {lead.follow_up_date}</Tag>
          )}
        </div>
      </div>

      {/* Role + salary */}
      {(lead.role_or_category || lead.salary_text) && (
        <DrawerSection label="Role">
          {lead.role_or_category && (
            <div className="text-text text-[14px] font-medium">
              {lead.role_or_category}
            </div>
          )}
          {lead.salary_text && (
            <div className="text-label text-text-muted flex items-center gap-1.5">
              <DollarSign size={14} aria-hidden="true" />
              {lead.salary_text}
            </div>
          )}
        </DrawerSection>
      )}

      {/* Contact — the work-the-lead target. Shared card with staging. */}
      <DrawerSection label="Contact">
        <LeadContactCard contact={lead.contact} />
      </DrawerSection>

      {/* Lane-A outreach loop — draft/send/track for contactable leads (v2 #1). */}
      <DraftOutreach key={`draft-${lead.id}`} lead={lead} onContacted={onSaved} />

      {lead.summary && (
        <DrawerSection label="Notes">
          <p className="text-label text-text-muted leading-5">{lead.summary}</p>
        </DrawerSection>
      )}

      {/* Change status — quick lifecycle actions (were bare buttons on a panel). */}
      <DrawerSection label="Change status">
        <div className="flex flex-wrap gap-2">
          {STATUSES.filter((s) => s !== lead.status).map((s) => (
            <Button key={s} variant="outline" size="sm" onClick={() => onSetStatus(s)}>
              {statusLabel(s)}
            </Button>
          ))}
        </div>
      </DrawerSection>

      {/* Audit F-21. Deliberately NOT a fifth lifecycle chip above: `dead` records our
          judgement about a lead, this records THEIR instruction, and conflating the two is
          what left the documented opt-out procedure unexecutable. Separate section, separate
          confirm, and it writes lead_suppression so the next harvest cannot re-surface them. */}
      <OptOutControl key={`opt-out-${lead.id}`} lead={lead} onSuppressed={onSaved} />

      {/* Park / categorise — keyed by lead id so local state resets per selection. */}
      <CategoriseForm key={`park-${lead.id}`} lead={lead} onSaved={onSaved} />

      {/* Conversion linking (L4) */}
      <DrawerSection label="Account link">
        {lead.converted_user_id ? (
          <p className="text-text-muted text-sm break-all">
            Linked to account <span className="font-mono">{lead.converted_user_id}</span>.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            <Button
              variant="outline"
              size="sm"
              className="w-fit"
              onClick={() => onLoadSuggestions(lead.id)}
            >
              Find account matches
            </Button>
            {suggestions !== null &&
              (suggestions.length === 0 ? (
                <p className="text-label text-text-muted">
                  No matching accounts (exact contact email or similar farm name).
                </p>
              ) : (
                <div className="flex flex-col gap-1.5">
                  {suggestions.map((sug) => (
                    <Button
                      key={sug.candidate_user_id}
                      variant="outline"
                      size="sm"
                      className="w-fit gap-2"
                      onClick={() => onLinkUser(sug.candidate_user_id)}
                    >
                      <span>{sug.candidate_email}</span>
                      <span className="text-micro text-text-muted font-medium">{MATCH_LABEL[sug.match] ?? sug.match}</span>
                    </Button>
                  ))}
                </div>
              ))}
          </div>
        )}
      </DrawerSection>
    </DrawerShell>
  )
}

export function AdminLeads() {
  const [selected, setSelected] = useState<LeadRow | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const [suggestions, setSuggestions] = useState<Suggestion[] | null>(null)

  // L4 conversion linking: suggestions surface candidate accounts (exact
  // contact-email or fuzzy farm_name); the human confirms the link.
  async function loadSuggestions(leadId: string) {
    setSuggestions(null)
    const { data, error } = await supabase.rpc('admin_lead_conversion_suggestions')
    if (error) {
      toast.error(`Could not load matches: ${error.message}`)
      return
    }
    setSuggestions(((data as Suggestion[] | null) ?? []).filter((s) => s.lead_id === leadId))
  }

  async function linkUser(userId: string) {
    if (!selected) return
    const { error } = await supabase.rpc('admin_lead_link_user', {
      p_lead_id: selected.id,
      p_user_id: userId,
    })
    if (error) {
      toast.error(`Link failed: ${error.message}`)
      return
    }
    toast.success('Linked to account — marked onboarded')
    setSelected(null)
    setSuggestions(null)
    setRefreshKey((k) => k + 1)
  }

  async function setStatus(status: LeadRow['status']) {
    if (!selected) return
    const { error } = await supabase.rpc('admin_lead_set_status', {
      p_lead_id: selected.id,
      p_status: status,
    })
    if (error) {
      toast.error(`Status change failed: ${error.message}`)
      return
    }
    toast.success(`Marked ${statusLabel(status)}`)
    setSelected(null)
    setRefreshKey((k) => k + 1)
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Leads"
        title="Leads pipeline"
        description="Approved leads only. Open a lead to work it."
      />

      <LeadsFunnel refreshKey={refreshKey} />

      {selected && (
        <LeadDrawer
          lead={selected}
          suggestions={suggestions}
          onClose={() => {
            setSelected(null)
            setSuggestions(null)
          }}
          onSetStatus={setStatus}
          onLoadSuggestions={loadSuggestions}
          onLinkUser={linkUser}
          onSaved={() => {
            setSelected(null)
            setRefreshKey((k) => k + 1)
          }}
        />
      )}

      <AdminTable<LeadRow>
        key={refreshKey}
        rpc="admin_leads_list"
        inCard
        searchable
        searchPlaceholder="Search by name, region, status, source…"
        emptyHeading="No leads yet"
        emptyBody="Approve captures from the staging queue to build the pipeline."
        errorCopy="We could not load the leads."
        onRowClick={(row) => {
          setSelected(row)
          setSuggestions(null)
        }}
        columns={[
          { key: 'display_name', label: 'Name / business' },
          { key: 'contact', label: 'Contact' },
          { key: 'type', label: 'Type' },
          { key: 'region', label: 'Region' },
          { key: 'status', label: 'Status' },
          { key: 'source', label: 'Source' },
          { key: 'status_changed_at', label: 'Updated' },
        ]}
        renderRow={(row, onClick) => (
          <>
            <td className="px-4 text-sm font-medium">
              {/* The keyboard path to the drawer (W6-shell-01). */}
              <RowOpenButton onClick={onClick}>
                <span className="block max-w-[220px] truncate" title={row.display_name}>
                  {row.display_name}
                </span>
              </RowOpenButton>
            </td>
            {/* A2: contact-at-a-glance so the pipeline is workable from the list. */}
            <td className="px-4 text-sm">
              <ContactGlyphs contact={row.contact} />
            </td>
            <td className="px-4 text-sm">{TYPE_LABEL[row.type] ?? row.type}</td>
            <td className="px-4 text-sm">{row.region ?? '—'}</td>
            <td className="px-4 text-sm">
              <div className="flex flex-wrap items-center gap-1.5">
                <Tag variant={STATUS_TAG[row.status]?.variant ?? 'grey'}>{statusLabel(row.status)}</Tag>
                {row.category === 'overseas' && <Tag variant="grey">Overseas</Tag>}
                {row.status === 'follow_up' && row.follow_up_date && (
                  <span className="text-label text-text-muted">{row.follow_up_date}</span>
                )}
              </div>
            </td>
            <td className="px-4 text-sm whitespace-nowrap">{sourceLabel(row.source)}</td>
            <td className="px-4 text-sm">
              {new Date(row.status_changed_at).toLocaleDateString('en-NZ', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })}
            </td>
          </>
        )}
      />
    </div>
  )
}
