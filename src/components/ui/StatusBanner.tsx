import { cn } from '@/lib/utils'

export type StatusVariant = 'shortlisted' | 'interview' | 'offer' | 'declined'

export interface StatusBannerProps {
  variant: StatusVariant
  actions?: React.ReactNode
  className?: string
}

const bannerVariants: Record<
  StatusVariant,
  { wrapper: string; title: string; body: string; titleColor: string; bodyNeedsActions?: boolean }
> = {
  shortlisted: {
    // Good news on the seeker side: straw, not amber (amber is the caution signal).
    wrapper: 'bg-straw-2 border-straw',
    title: "You've been shortlisted",
    body: 'The employer has added you to their shortlist.',
    titleColor: 'text-text',
  },
  interview: {
    wrapper: 'bg-success-bg border-success',
    title: "You've been invited to interview",
    // Only true where Accept/Decline render: the dashboard passes no handlers (W4-dash-07).
    body: 'Let the employer know if you can make it.',
    titleColor: 'text-text',
    bodyNeedsActions: true,
  },
  offer: {
    wrapper: 'bg-success-bg border-success',
    title: "You've received an offer",
    // Was "Review the offer details below." The card holds no offer details (W4-apps-11).
    body: '',
    titleColor: 'text-text',
  },
  declined: {
    // Neutral, not red: a closed application is news, not an error the worker made.
    wrapper: 'bg-surface-2 border-border',
    title: "This application wasn't successful",
    body: '',
    titleColor: 'text-text',
  },
}

export function StatusBanner({ variant, actions, className }: StatusBannerProps) {
  const config = bannerVariants[variant]

  const showBody = config.body && (!config.bodyNeedsActions || actions)

  // A flush band, not a bordered box: its only host is ApplicationCard, which is
  // already a bordered rounded-12 card, so a second border read as card-in-card
  // (W4-apps-11). Divider below only; the host's overflow-hidden clips the corners.
  return (
    <div className={cn('border-b px-4 py-3', config.wrapper, className)}>
      <p className={cn('font-body text-[17px] leading-[23px] font-bold', config.titleColor)}>
        {config.title}
      </p>
      {showBody && <p className="text-text-muted font-body mt-1 text-[14px]">{config.body}</p>}
      {actions && <div className="mt-3 flex gap-2">{actions}</div>}
    </div>
  )
}
