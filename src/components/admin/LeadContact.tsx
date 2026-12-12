import type { MouseEvent } from 'react'
import { Mail, Phone, Link2 } from 'lucide-react'

/**
 * Shared lead-contact rendering for the staging review panel and the approved
 * pipeline. One source of truth so contact display can't drift between pages.
 * Contact fields are extract-only (never inferred) — see lead-harvest normalise().
 */

export interface LeadContact {
  email?: string
  phone?: string
  url?: string
  name?: string
  notes?: string
}

function hasContact(c?: LeadContact | null): c is LeadContact {
  return !!c && Object.keys(c).length > 0
}

const RING = 'focus-visible:outline-brand focus-visible:outline-2 focus-visible:outline-offset-2'

const telHref = (phone: string) => `tel:${phone.replace(/\s/g, '')}`

/** Prominent contact block for a detail panel — the "work the lead" target. */
export function LeadContactCard({ contact }: { contact?: LeadContact | null }) {
  if (!hasContact(contact)) {
    return (
      <p className="text-label text-text-muted">No contact printed in the ad</p>
    )
  }
  return (
    // No inner "Contact" eyebrow: every caller wraps this in a DrawerSection that
    // already says Contact.
    <div className="border-brand/40 bg-surface-2 rounded-8 border p-3">
      {contact.name && <div className="text-[15px] font-bold">{contact.name}</div>}
      {contact.email && (
        <div className="mt-0.5">
          <a className={`text-brand-hover text-[14px] font-medium underline ${RING}`} href={`mailto:${contact.email}`}>
            {contact.email}
          </a>
        </div>
      )}
      {contact.phone && (
        <div className="mt-0.5">
          <a className={`text-brand-hover text-[14px] font-medium underline ${RING}`} href={telHref(contact.phone)}>
            {contact.phone}
          </a>
        </div>
      )}
      {contact.url && (
        <div className="mt-0.5">
          <a
            className={`text-brand-hover text-label break-all underline ${RING}`}
            href={contact.url}
            target="_blank"
            rel="noreferrer"
          >
            {contact.url}
          </a>
        </div>
      )}
      {contact.notes && (
        <div className="text-label text-text-muted mt-1">
          {contact.notes}
        </div>
      )}
    </div>
  )
}

/**
 * Compact at-a-glance contact glyphs for a table row — triage who's workable
 * without opening each lead. Clicks stop propagation so they don't trigger the
 * row's onClick.
 */
export function ContactGlyphs({ contact }: { contact?: LeadContact | null }) {
  // No contact → blank, not a dash. A "—" in an otherwise-populated row reads as
  // a load failure; an empty cell reads as "no contact" (i.e. a Lane B lead).
  if (!hasContact(contact)) {
    return null
  }
  const stop = (e: MouseEvent) => e.stopPropagation()
  // The name lives on the link, the icon is decoration (W6-leads-03): an aria-label
  // on a bare lucide <svg> with no role is not reliably announced.
  const link = `hover:text-brand-hover inline-flex h-11 w-11 items-center justify-center rounded-8 transition-colors ${RING}`
  return (
    <span className="text-text-muted -mx-3 flex items-center">
      {contact.email && (
        <a
          href={`mailto:${contact.email}`}
          title={contact.email}
          aria-label={`Email ${contact.email}`}
          onClick={stop}
          className={link}
        >
          <Mail size={15} aria-hidden="true" />
        </a>
      )}
      {contact.phone && (
        <a
          href={telHref(contact.phone)}
          title={contact.phone}
          aria-label={`Call ${contact.phone}`}
          onClick={stop}
          className={link}
        >
          <Phone size={15} aria-hidden="true" />
        </a>
      )}
      {!contact.email && !contact.phone && contact.url && (
        <span role="img" aria-label="Profile link only" title="Profile link only" className="inline-flex h-11 w-11 items-center justify-center">
          <Link2 size={15} aria-hidden="true" />
        </span>
      )}
    </span>
  )
}
