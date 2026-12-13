import { Button } from '@/components/ui/Button'
import { PLACEMENT_FEE_TIERS } from '@/types/domain'

// Onboarding pricing preview. Was a three-tier ladder ($100/$150/$200) behind a
// "first listing free" badge; directive 1.19 retired both. Listings are free and
// unlimited, so this step's job is no longer to sell a tier. It is to make sure an
// employer finishes onboarding already knowing where the one fee is, because the
// alternative is discovering it at shortlist.
//
// TierCard and LISTING_TIERS are deliberately not imported. Featured ($99) returns
// as its own surface when its traffic trigger fires.

interface Step6Props {
  onComplete: (data: Record<string, never>) => void
  onBack?: () => void
}

// Band wording mirrors the published Pricing page (Pricing.tsx); amounts come from the
// same table calculatePlacementFee reads, so the two cannot drift.
const BANDS: Array<[string, string]> = [
  ['Under $55,000', PLACEMENT_FEE_TIERS.entry.displayAmount],
  ['$55,000 to $80,000', PLACEMENT_FEE_TIERS.experienced.displayAmount],
  ['$80,000 and above', PLACEMENT_FEE_TIERS.senior.displayAmount],
]

export function Step6Pricing({ onComplete, onBack }: Step6Props) {
  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    onComplete({})
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <h2 className="text-text text-lg font-bold">What it costs</h2>
      </div>

      <p className="font-body text-brand-900 bg-brand-50 rounded-12 p-3 text-center text-[13px] font-medium">
        Listing jobs is free. All of them, always. No card required.
      </p>

      <div className="bg-surface-2 rounded-12 p-5">
        <p className="text-label text-text font-bold">You pay one fee, once, only if you hire</p>
        <p className="text-text-muted mt-1 text-[13px]">
          Set by the salary band on the listing. Accepted when you shortlist someone, which
          is when their phone, email and CV unlock.
        </p>

        <dl className="mt-4 space-y-2">
          {BANDS.map(([band, fee]) => (
            <div
              key={band}
              className="border-border flex items-baseline justify-between gap-4 border-t pt-2 text-[13px]"
            >
              <dt className="text-text-muted">{band}</dt>
              <dd className="text-text shrink-0 font-bold tabular-nums">{fee} + GST</dd>
            </div>
          ))}
        </dl>
        <p className="text-text-muted mt-3 text-[13px]">
          Manager, head, senior and supervisor roles move up one band.
        </p>

        <p className="text-text-muted mt-4 text-[13px]">
          Every placement fee includes a replacement guarantee: 90 days on permanent roles,
          30 days on fixed term. Casual and relief work carries no guarantee.
        </p>
      </div>

      <div className="flex justify-between pt-2">
        {onBack && (
          <Button type="button" variant="ghost" size="md" onClick={onBack}>
            Back
          </Button>
        )}
        <Button type="submit" variant="primary" size="md" className={onBack ? '' : 'ml-auto'}>
          Continue
        </Button>
      </div>
    </form>
  )
}
