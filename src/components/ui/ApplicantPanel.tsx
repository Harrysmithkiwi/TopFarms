import { useEffect, useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { Tag } from '@/components/ui/Tag'
import { MatchCircle } from '@/components/ui/MatchCircle'
import { Select } from '@/components/ui/Select'
import { AICandidateSummary } from '@/components/ui/AICandidateSummary'
import { MatchBreakdown } from '@/components/ui/MatchBreakdown'
import { ApplicantDocuments } from '@/components/ui/ApplicantDocuments'
import { DocumentsVerifiedBadge } from '@/components/ui/DocumentsVerifiedBadge'
import { supabase } from '@/lib/supabase'
import type { ApplicationStatus, MatchScore, SeekerContact } from '@/types/domain'
import {
  VALID_TRANSITIONS,
  APPLICATION_STATUS_LABELS,
  visaLabel,
  dairynzLabel,
} from '@/types/domain'
import { Textarea } from '@/components/ui/Textarea'
import { Checkbox } from '@/components/ui/Checkbox'
import { Button } from '@/components/ui/Button'
import { reportError } from '@/lib/observability'
import { isNewApplication } from '@/lib/newApplicants'

// Section labels: sentence case at the 13px label step. Were 11px uppercase tracked
// semibold with an inline colour (W5-applicants-13).
const SECTION_LABEL = 'font-body text-text-muted text-label mb-2 font-medium'
const FIELD_LABEL = 'font-body text-text-subtle text-micro'
const FIELD_VALUE = 'font-body text-text text-label'

type TagVariant = 'green' | 'warn' | 'blue' | 'grey' | 'purple' | 'red'

const STATUS_TAG_VARIANT: Record<ApplicationStatus, TagVariant> = {
  applied: 'blue',
  review: 'warn',
  interview: 'warn', // was 'orange' (1.93:1, below AA) — 'warn' uses --color-warn-text-on-bg (6.37:1)
  shortlisted: 'purple',
  offered: 'green',
  hired: 'green',
  declined: 'red',
  withdrawn: 'grey',
}

interface SeekerProfile {
  id: string
  user_id?: string
  region?: string
  years_experience?: number
  sector_pref?: string[]
  visa_status?: string
  dairynz_level?: string
  couples_seeking?: boolean
  accommodation_needed?: boolean
  shed_types_experienced?: string[]
  herd_sizes_worked?: string[]
}

interface SeekerSkill {
  skill_id: string
  proficiency: string
  skills: { name: string; category: string }
}

interface ApplicantPanelApplication {
  id: string
  status: ApplicationStatus
  cover_note?: string
  created_at: string
  viewed_at?: string | null
  interview_accepted_at?: string | null
  seeker_profiles: SeekerProfile
  seeker_skills?: SeekerSkill[]
  application_notes?: string
}

interface ApplicantPanelProps {
  application: ApplicantPanelApplication
  matchScore?: MatchScore | null
  contacts?: SeekerContact | null
  onTransition: (applicationId: string, newStatus: ApplicationStatus, note?: string) => void
  expanded: boolean
  onToggle: () => void
  isSelected?: boolean
  onSelect?: (id: string) => void
  aiSummary?: string | null
  onAiSummaryLoaded?: (appId: string, summary: string) => void
  jobId: string
}

const TAB_LABELS = {
  profile: 'Profile',
  match: 'Match breakdown',
  interview: 'Interview',
  notes: 'Notes',
} as const

const PROFICIENCY_VARIANT: Record<string, TagVariant> = {
  basic: 'grey',
  intermediate: 'warn',
  advanced: 'green',
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-NZ', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function getMatchHighlights(score: MatchScore, profile: SeekerProfile): string[] {
  const highlights: string[] = []
  const bd = score.breakdown

  // Thresholds are FRACTIONS of each dimension's maximum, not absolute points. The v2
  // version hard-coded absolutes and three of them were already unreachable when the maxima
  // changed — `location >= 16` against a 15-point dimension can never fire, and a highlight
  // that never renders looks identical to a candidate who did not earn it.
  const at = (v: number | null | undefined, max: number, frac: number) => (v ?? 0) >= max * frac

  // Order matters: the first three win. Role and terms lead because they are what the job
  // IS — v2 could not surface either, since it scored neither.
  if (at(bd.role, 18, 1)) highlights.push('Exactly the role they are after')
  else if (at(bd.role, 18, 0.6)) highlights.push('A role they would step into')
  if (at(bd.contract, 12, 1)) highlights.push('Wants this kind of engagement')
  if (at(bd.skills, 15, 0.8)) highlights.push('Strong skill alignment')
  if (at(bd.location, 15, 1))
    highlights.push(profile.region ? `Same region (${profile.region})` : 'Location match')
  else if (at(bd.location, 15, 0.6)) highlights.push('Open to relocation')
  if (at(bd.experience, 10, 1)) highlights.push('Experience fits the level')
  if (at(bd.accommodation, 10, 0.8)) highlights.push('Accommodation needs match')
  if (at(bd.timing, 6, 1)) highlights.push('Available when the role starts')
  if (at(bd.salary, 8, 1)) highlights.push('Salary expectations compatible')
  if (at(bd.shed_type, 3, 1)) highlights.push('Shed experience matches')

  return highlights.slice(0, 3)
}

export function ApplicantPanel({
  application,
  matchScore,
  contacts,
  onTransition,
  expanded,
  onToggle,
  isSelected,
  onSelect,
  aiSummary,
  onAiSummaryLoaded,
  jobId,
}: ApplicantPanelProps) {
  const [selectedStatus, setSelectedStatus] = useState<ApplicationStatus | ''>('')
  // The "transition note" field is gone: handleTransition never saved it and no
  // column holds it (application_events has none), so it was collected and dropped.
  // Phase 2 Option C: default tab is the structured Profile — the CV document is
  // paywalled until the placement fee is acknowledged, and the profile + match
  // breakdown + AI summary are the pre-placement decision surface.
  const [activeTab, setActiveTab] = useState<'profile' | 'match' | 'interview' | 'notes'>('profile')
  const [notes, setNotes] = useState(application.application_notes ?? '')
  const [savingNotes, setSavingNotes] = useState(false)
  // Phase 21 plan 21-08 — Track B "Documents Verified" badge predicate.
  // Lightweight head-count query (status='approved' filter, limit 1) — we only need the boolean,
  // not the rows. ApplicantDocuments still does its own fetch for the document list; this is
  // a separate one-row check scoped to the panel header so the badge surfaces without expanding.
  // PRIV-02 baseline preserved: no identity-document filtering needed here (status='approved' is
  // orthogonal to document_type; the identity-exclusion lives in ApplicantDocuments / Edge fn).
  const [hasVerifiedDocuments, setHasVerifiedDocuments] = useState(false)

  const seeker = application.seeker_profiles

  useEffect(() => {
    const seekerId = application.seeker_profiles?.id
    if (!seekerId) return
    let cancelled = false
    supabase
      .from('seeker_documents')
      .select('id', { head: true, count: 'exact' })
      .eq('seeker_id', seekerId)
      .eq('status', 'approved')
      .limit(1)
      .then(({ count }) => {
        if (!cancelled) setHasVerifiedDocuments((count ?? 0) > 0)
      })
    return () => {
      cancelled = true
    }
  }, [application.seeker_profiles?.id])
  const validNext = VALID_TRANSITIONS[application.status]
  const isFinalStage = validNext.length === 0

  const transitionOptions = validNext.map((s) => ({
    value: s,
    label:
      s === 'shortlisted' ? 'Shortlist — unlocks contact details' : APPLICATION_STATUS_LABELS[s],
  }))

  const seekerLabel = [
    seeker.region ? `Seeker from ${seeker.region}` : 'Seeker',
    seeker.years_experience != null ? `${seeker.years_experience}yr experience` : null,
  ]
    .filter(Boolean)
    .join(' - ')

  function handleUpdateStatus() {
    if (!selectedStatus) return
    onTransition(application.id, selectedStatus as ApplicationStatus)
    setSelectedStatus('')
  }

  async function saveNotes() {
    setSavingNotes(true)
    const { error } = await supabase
      .from('applications')
      .update({ application_notes: notes })
      .eq('id', application.id)
    setSavingNotes(false)
    // Said "Notes saved" whatever the server answered.
    if (error) {
      reportError('applicant panel: save notes', error)
      toast.error("Your notes didn't save. Try again.")
      return
    }
    toast.success('Notes saved')
  }

  const highlights = matchScore ? getMatchHighlights(matchScore, seeker) : []

  return (
    <div className="bg-surface border-border rounded-12 overflow-hidden border-[1.5px]">
      {/* Collapsed row. The bulk checkbox is a SIBLING of the toggle, never a
          child: a control inside a button is nested-interactive — unreachable by
          keyboard and announced as one control. */}
      <div className={cn('flex items-stretch', expanded && 'border-border border-b')}>
        {/* Bulk selection: the shared 22px Checkbox with its 44px hit area. */}
        {onSelect && (
          <span className="flex flex-shrink-0 items-center pl-4">
            <Checkbox
              checked={isSelected ?? false}
              onCheckedChange={() => onSelect(application.id)}
              aria-label={`Select ${seekerLabel}`}
            />
          </span>
        )}

        <button
          type="button"
          onClick={onToggle}
          aria-expanded={expanded}
          className="hover:bg-surface-2/40 focus-visible:outline-brand flex min-w-0 flex-1 items-center gap-4 p-4 text-left transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2"
        >
          {/* Seeker label */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <p className="font-body text-text min-w-0 truncate text-[14px] font-bold">
                {seekerLabel}
              </p>
              {/* Not opened yet; cleared by the first expand (ApplicantDashboard). Called
                  "Unopened", not "New": "New" is already a status filter on this board. */}
              {isNewApplication(application) && (
                <Tag variant="blue" className="flex-shrink-0">
                  Unopened <span className="sr-only">application</span>
                </Tag>
              )}
              {/* Phase 21 plan 21-08 — Track B: visible to employer when seeker has ≥1 approved doc. */}
              <DocumentsVerifiedBadge hasVerifiedDocuments={hasVerifiedDocuments} />
            </div>
            {application.seeker_skills && application.seeker_skills.length > 0 && (
              <div className="mt-1 flex flex-wrap gap-1">
                {application.seeker_skills.slice(0, 3).map((sk) => (
                  <Tag key={sk.skill_id} variant="grey" className="px-2 py-0.5">
                    {sk.skills.name}
                  </Tag>
                ))}
              </div>
            )}
          </div>

          {/* Match circle */}
          {matchScore != null && (
            <MatchCircle score={matchScore.total_score} size="sm" className="flex-shrink-0" />
          )}

          {/* Applied date + status tag */}
          <div className="flex flex-shrink-0 flex-col items-end gap-1">
            <Tag variant={STATUS_TAG_VARIANT[application.status]}>
              {APPLICATION_STATUS_LABELS[application.status]}
            </Tag>
            {application.status === 'interview' && application.interview_accepted_at && (
              <Tag variant="green">Accepted</Tag>
            )}
            <span className="font-body text-text-subtle text-micro">
              {formatDate(application.created_at)}
            </span>
          </div>

          {/* Chevron */}
          <div className="text-text-muted flex-shrink-0" aria-hidden="true">
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </div>
        </button>
      </div>

      {/* Expanded panel */}
      {expanded && (
        <div className="space-y-4 p-4">
          {/* AI Summary */}
          <AICandidateSummary
            applicationId={application.id}
            jobId={jobId}
            seekerId={application.seeker_profiles?.id ?? ''}
            cachedSummary={aiSummary ?? null}
            onSummaryLoaded={(summary) => onAiSummaryLoaded?.(application.id, summary)}
            isExpanded={expanded}
          />

          {/* Tab bar */}
          {/* View switcher. aria-pressed toggle buttons, not a tablist: no arrow-key
              contract to keep, and the pressed state is announced. */}
          <div
            className="border-border flex flex-wrap border-b"
            role="group"
            aria-label="Applicant details"
          >
            {(['profile', 'match', 'interview', 'notes'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                aria-pressed={activeTab === tab}
                onClick={() => setActiveTab(tab)}
                className={cn(
                  'font-body text-label focus-visible:outline-brand min-h-11 px-4 font-medium transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2',
                  activeTab === tab
                    ? 'text-brand-hover border-brand border-b-2'
                    : 'text-text-muted hover:text-text',
                )}
              >
                {TAB_LABELS[tab]}
              </button>
            ))}
          </div>

          {/* Profile tab — structured profile, documents, contacts */}
          {activeTab === 'profile' && (
            <div className="space-y-5">
              {/* Match highlights */}
              {highlights.length > 0 && (
                <div>
                  <p className={SECTION_LABEL}>Match highlights</p>
                  <ul className="space-y-1">
                    {highlights.map((h) => (
                      <li
                        key={h}
                        className="font-body text-text-muted flex items-center gap-2 text-[13px]"
                      >
                        <span className="bg-brand h-1.5 w-1.5 flex-shrink-0 rounded-full" />
                        {h}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Seeker profile details */}
              <div>
                <p className={SECTION_LABEL}>Seeker profile</p>
                <div className="grid grid-cols-2 gap-x-6 gap-y-2">
                  {seeker.region && (
                    <div>
                      <span className={FIELD_LABEL}>Region</span>
                      <p className={FIELD_VALUE}>{seeker.region}</p>
                    </div>
                  )}
                  {seeker.years_experience != null && (
                    <div>
                      <span className={FIELD_LABEL}>Experience</span>
                      <p className={FIELD_VALUE}>{seeker.years_experience} years</p>
                    </div>
                  )}
                  {seeker.visa_status && (
                    <div>
                      <span className={FIELD_LABEL}>Visa status</span>
                      <p className={FIELD_VALUE}>{visaLabel(seeker.visa_status)}</p>
                    </div>
                  )}
                  {seeker.dairynz_level && (
                    <div>
                      <span className={FIELD_LABEL}>DairyNZ level</span>
                      <p className={FIELD_VALUE}>{dairynzLabel(seeker.dairynz_level)}</p>
                    </div>
                  )}
                  {seeker.shed_types_experienced && seeker.shed_types_experienced.length > 0 && (
                    <div>
                      <span className={FIELD_LABEL}>Shed types</span>
                      <p className={cn(FIELD_VALUE, 'capitalize')}>
                        {seeker.shed_types_experienced.join(', ')}
                      </p>
                    </div>
                  )}
                  {seeker.herd_sizes_worked && seeker.herd_sizes_worked.length > 0 && (
                    <div>
                      <span className={FIELD_LABEL}>Herd sizes</span>
                      <p className={FIELD_VALUE}>{seeker.herd_sizes_worked.join(', ')}</p>
                    </div>
                  )}
                  {seeker.couples_seeking != null && (
                    <div>
                      <span className={FIELD_LABEL}>Couples seeking</span>
                      <p className={FIELD_VALUE}>{seeker.couples_seeking ? 'Yes' : 'No'}</p>
                    </div>
                  )}
                  {seeker.accommodation_needed != null && (
                    <div>
                      <span className={FIELD_LABEL}>Accommodation needed</span>
                      <p className={FIELD_VALUE}>{seeker.accommodation_needed ? 'Yes' : 'No'}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Skills section */}
              {application.seeker_skills && application.seeker_skills.length > 0 && (
                <div>
                  <p className={SECTION_LABEL}>Skills</p>
                  <div className="flex flex-wrap gap-2">
                    {application.seeker_skills.map((sk) => (
                      <div key={sk.skill_id} className="flex items-center gap-1.5">
                        <span className="font-body text-text text-xs">{sk.skills.name}</span>
                        <Tag
                          variant={PROFICIENCY_VARIANT[sk.proficiency] ?? 'grey'}
                          className="capitalize"
                        >
                          {sk.proficiency}
                        </Tag>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Documents — certificates/references visible for any application
                  status; the CV unlocks when the placement fee is acknowledged
                  (contacts released ⇒ acknowledged — same predicate). Identity
                  exclusion unchanged. See ApplicantDocuments. */}
              <ApplicantDocuments
                applicationId={application.id}
                seekerId={application.seeker_profiles.id}
                cvUnlocked={!!contacts}
              />

              {/* Contact Details — only shown for shortlisted/offered/hired */}
              {['shortlisted', 'offered', 'hired'].includes(application.status) && (
                <div>
                  <p className={SECTION_LABEL}>Contact details</p>
                  <div className="grid grid-cols-2 gap-x-6 gap-y-2">
                    <div>
                      <span className={FIELD_LABEL}>Phone</span>
                      {contacts ? (
                        contacts.phone ? (
                          <p className={FIELD_VALUE}>{contacts.phone}</p>
                        ) : (
                          <p className="font-body text-text-subtle text-label">Not provided</p>
                        )
                      ) : (
                        <p
                          className="font-body text-text-muted text-label blur-sm select-none"
                          aria-hidden="true"
                        >
                          ••• ••• ••••
                        </p>
                      )}
                    </div>
                    <div>
                      <span className={FIELD_LABEL}>Email</span>
                      {contacts ? (
                        <p className={FIELD_VALUE}>{contacts.email}</p>
                      ) : (
                        <p
                          className="font-body text-text-muted text-label blur-sm select-none"
                          aria-hidden="true"
                        >
                          •••••@•••••
                        </p>
                      )}
                    </div>
                  </div>
                  {!contacts && (
                    <p className="font-body text-text-muted mt-2 text-xs">
                      Contact details unlock when you shortlist this candidate.
                    </p>
                  )}
                </div>
              )}

              {/* Cover note */}
              {application.cover_note && (
                <div>
                  <p className={SECTION_LABEL}>Cover note</p>
                  <blockquote className="border-border font-body text-text-muted text-label border-l-[3px] pl-3">
                    {application.cover_note}
                  </blockquote>
                </div>
              )}

              {/* Pipeline stage */}
              <div>
                <p className={SECTION_LABEL}>Pipeline stage</p>
                <div className="flex flex-wrap items-center gap-3">
                  <Tag variant={STATUS_TAG_VARIANT[application.status]}>
                    {APPLICATION_STATUS_LABELS[application.status]}
                  </Tag>
                </div>

                {isFinalStage ? (
                  <p className="font-body text-text-subtle text-label mt-2">Final stage</p>
                ) : (
                  <div className="mt-3 space-y-3">
                    <Select
                      label="Move to"
                      placeholder="Select next stage…"
                      options={transitionOptions}
                      value={selectedStatus}
                      onValueChange={(v) => setSelectedStatus(v as ApplicationStatus)}
                    />

                    <Button size="sm" onClick={handleUpdateStatus} disabled={!selectedStatus}>
                      Update status
                    </Button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Match Breakdown tab */}
          {activeTab === 'match' && matchScore && (
            /* Employer view: v11-DIRECTIVE §1.4 permits the number here, and only here. */
            <MatchBreakdown score={matchScore} audience="employer" />
          )}
          {activeTab === 'match' && !matchScore && (
            <p className="font-body text-text-muted text-label">
              No match score for this applicant yet.
            </p>
          )}

          {/* Interview tab — the acceptance is the seeker's persisted answer
              (applications.interview_accepted_at, written by accept_interview). */}
          {activeTab === 'interview' && (
            <div className="py-4">
              {application.status === 'interview' ? (
                application.interview_accepted_at ? (
                  <p className="font-body text-text text-[14px] font-medium">
                    ✓ Interview accepted{' '}
                    {new Date(application.interview_accepted_at).toLocaleDateString('en-NZ', {
                      day: 'numeric',
                      month: 'short',
                    })}{' '}
                    — contact the candidate to arrange a time.
                  </p>
                ) : (
                  <p className="font-body text-text-muted text-[14px]">
                    Interview requested — waiting for the candidate to respond.
                  </p>
                )
              ) : (
                <p className="font-body text-text-muted text-[14px]">
                  Move this application to Interview to request one. Scheduling tools are coming in
                  a future release.
                </p>
              )}
            </div>
          )}

          {/* Notes tab */}
          {activeTab === 'notes' && (
            <div className="space-y-3">
              <Textarea
                aria-label="Private notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add private notes about this applicant…"
                rows={4}
              />
              <Button size="sm" onClick={saveNotes} pending={savingNotes}>
                Save notes
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
