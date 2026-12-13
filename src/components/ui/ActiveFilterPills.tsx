import { X } from 'lucide-react'
import { sectorLabel } from '@/lib/savedSearch'
import { CONTRACT_TYPE_PREFS } from '@/lib/constants'
import { formatPay } from '@/lib/formatPay'
import { labelFrom } from '@/types/domain'

interface ActiveFilterPillsProps {
  searchParams: URLSearchParams
  onRemove: (key: string, value?: string) => void
}

const PILL_LABEL_MAP: Record<string, (v: string) => string> = {
  // Audit M3: Home's sector links send `sector`, and it had no pill, like `q` before F-17.
  sector: (v) => `Sector: ${sectorLabel(v)}`,
  shed_type: (v) => `Shed: ${v}`,
  region: (v) => `Region: ${v}`,
  role_type: (v) => `Role: ${v.replace(/_/g, ' ')}`,
  contract_type: (v) => `Contract: ${labelFrom(CONTRACT_TYPE_PREFS, v)}`,
  herd_size: (v) => `Herd: ${v}`,
  accommodation_type: (v) => `Accommodation: ${v.replace(/_/g, ' ')}`,
  // Audit F-17: `q` was READ by JobSearch and sent by OpenRolesSection, but appeared in no
  // registry — so a text search produced no pill, could not be cleared, was not saved with a
  // saved search, and drove the "no filters applied" empty state while filtering hard.
  q: (v) => `Search: ${v}`,
  posted_recent: () => 'Posted < 7 days',
  visa: () => 'Visa sponsorship',
  accredited: () => 'Accredited employer',
}

// Single-value keys (remove entire param). `couples` was here and in the map with nothing
// writing it: "Couples welcome" is an accommodation_type value (P4 audit, Pattern 1).
const SINGLE_VALUE_KEYS = new Set(['q', 'posted_recent', 'visa', 'accredited'])

export function ActiveFilterPills({ searchParams, onRemove }: ActiveFilterPillsProps) {
  const pills: { key: string; value: string; label: string }[] = []

  for (const [key, labelFn] of Object.entries(PILL_LABEL_MAP)) {
    if (SINGLE_VALUE_KEYS.has(key)) {
      const val = searchParams.get(key)
      if (val) pills.push({ key, value: val, label: labelFn(val) })
    } else {
      const values = searchParams.getAll(key)
      values.forEach((v) => pills.push({ key, value: v, label: labelFn(v) }))
    }
  }

  // Include salary range if non-default
  const salaryMin = searchParams.get('salary_min')
  const salaryMax = searchParams.get('salary_max')
  if (salaryMin)
    pills.push({
      key: 'salary_min',
      value: salaryMin,
      label: `Min: ${formatPay(Number(salaryMin), Number(salaryMin))}`,
    })
  if (salaryMax)
    pills.push({
      key: 'salary_max',
      value: salaryMax,
      label: `Max: ${formatPay(Number(salaryMax), Number(salaryMax))}`,
    })

  if (pills.length === 0) return null

  // P0-4: the pill keeps its 26px look and a pseudo-element stretches its hit area to 44px,
  // so a row of pills does not grow. No outline-none: in Tailwind v4 it kills the ring.
  return (
    <div className="mb-4 flex flex-wrap gap-2">
      {pills.map((pill, i) => (
        <button
          key={`${pill.key}-${pill.value}-${i}`}
          type="button"
          onClick={() =>
            onRemove(pill.key, SINGLE_VALUE_KEYS.has(pill.key) ? undefined : pill.value)
          }
          className="bg-brand-50 border-brand/30 text-success-text-on-bg hover:bg-brand/20 focus-visible:outline-brand relative inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition-colors before:absolute before:inset-x-0 before:-inset-y-2.5 before:content-[''] focus-visible:outline-2 focus-visible:outline-offset-2"
          aria-label={`Remove ${pill.label} filter`}
        >
          {pill.label}
          <X className="h-3 w-3" aria-hidden="true" />
        </button>
      ))}
    </div>
  )
}
