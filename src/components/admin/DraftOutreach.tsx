import { useState } from 'react'
import { toast } from 'sonner'
import { DrawerSection } from '@/components/admin/DrawerShell'
import type { LeadContact } from '@/components/admin/LeadContact'
import { Tag } from '@/components/ui/Tag'
import { Button } from '@/components/ui/Button'
import { Textarea } from '@/components/ui/Textarea'
import { supabase } from '@/lib/supabase'
import { finishDraft } from '../../../supabase/functions/lead-draft-email/footer.ts'

// Split out of src/pages/admin/AdminLeads.tsx to keep both files under 20 KB.

export const inputCls =
  'border-border bg-surface rounded-8 border px-2 min-h-11 text-sm focus:border-brand focus-visible:outline-brand focus-visible:outline-2 focus-visible:outline-offset-2'

/** The lead fields the outreach loop reads. */
export interface DraftLead {
  id: string
  contact: LeadContact | null
  drafted_email: { subject: string; body: string } | null
  contacted_at: string | null
}

/**
 * Lane-A outreach loop (v2 #1): draft → edit → copy/open → mark contacted, for
 * leads that carry a contact email. Mirrors Lane B's send loop. Keyed by lead id
 * so state resets per selection.
 */
export function DraftOutreach({ lead, onContacted }: { lead: DraftLead; onContacted: () => void }) {
  const email = lead.contact?.email
  // finishDraft: drafts stored before the STOP/link ruling get the new ending on open.
  const [draft, setDraft] = useState<{ subject: string; body: string } | null>(
    lead.drafted_email
      ? { ...lead.drafted_email, body: finishDraft(lead.drafted_email.body) }
      : null,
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
    // Re-finish on copy: an edit can drop the link or the STOP line.
    const text = finishDraft(draft.body)
    let copied = false
    try {
      await navigator.clipboard.writeText(text)
      copied = true
    } catch {
      copied = false
    }
    const body = copied ? '' : `&body=${encodeURIComponent(text)}`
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
