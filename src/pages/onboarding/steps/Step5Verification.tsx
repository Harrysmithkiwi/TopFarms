import { useNavigate } from 'react-router'
import { Building2, Camera, FileText, type LucideIcon, Mail } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/utils'

interface Step5Props {
  onComplete: (data: Record<string, never>) => void
  onBack?: () => void
}

interface VerificationCardProps {
  icon: LucideIcon
  title: string
  description: string
  isVerified?: boolean
  onStart?: () => void
}

function VerificationCard({
  icon: Icon,
  title,
  description,
  isVerified,
  onStart,
}: VerificationCardProps) {
  return (
    <div
      className={cn(
        'flex items-start gap-4 rounded-12 border-[1.5px] p-4',
        isVerified ? 'border-brand bg-brand-50' : 'border-border bg-surface',
      )}
    >
      <Icon
        className={cn(
          'mt-0.5 h-6 w-6 flex-shrink-0',
          // Icon fill, not text: non-text 3:1 bar. contrast-exempt-non-text
          isVerified ? 'text-brand' : 'text-text-muted',
        )}
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1">
        <div className="mb-0.5 flex items-center gap-2">
          <p className="font-body text-text text-[13px] font-medium">{title}</p>
          {isVerified && (
            <span className="font-body text-success-text-on-bg bg-success-bg rounded-full px-2 py-0.5 text-[11px] font-medium">
              Verified
            </span>
          )}
        </div>
        <p className="text-text-muted text-[12px]">{description}</p>
      </div>
      {!isVerified && onStart && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onStart}
          className="flex-shrink-0"
        >
          Start now
        </Button>
      )}
    </div>
  )
}

export function Step5Verification({ onComplete, onBack }: Step5Props) {
  // The three verification routes already exist and are not gated on onboarding
  // being finished (legacyRoutes.tsx:303-315); onboarding_step is persisted per
  // step, so the wizard resumes here.
  //
  // No phone card (W3-emp-step5-02). It collected a number into local state and
  // submitted {}: employer_profiles has no phone column, and the real flow
  // (PhoneVerification -> auth.updateUser) is dead while phone auth is off
  // project-wide (see EmployerVerification.tsx). Restore it with that card.
  const navigate = useNavigate()

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    onComplete({})
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <h2 className="text-text text-lg font-bold">Verify your identity</h2>
        <p className="text-text-muted mt-1 text-sm">
          You can complete these later, from your dashboard.
        </p>
      </div>

      <div className="space-y-3">
        <VerificationCard
          icon={Mail}
          title="Email"
          description="Verified when you created your account"
          isVerified
        />

        <VerificationCard
          icon={Building2}
          title="NZBN"
          description="Verify with your New Zealand Business Number for full employer verification"
          onStart={() => navigate('/dashboard/employer/verification')}
        />

        <VerificationCard
          icon={FileText}
          title="Documents"
          description="Upload farm ownership documents or lease agreement"
          onStart={() => navigate('/dashboard/employer/verification/documents')}
        />

        <VerificationCard
          icon={Camera}
          title="Farm photos"
          description="Upload photos of your farm to build authenticity with candidates"
          onStart={() => navigate('/dashboard/employer/verification/photos')}
        />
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
