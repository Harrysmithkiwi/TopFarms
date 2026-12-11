import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Building2, Camera, FileText, type LucideIcon, Mail, Phone } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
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
        isVerified ? 'border-brand bg-[rgba(74,124,47,0.04)]' : 'border-border bg-surface',
      )}
    >
      <Icon
        className={cn(
          'mt-0.5 h-6 w-6 flex-shrink-0',
          // Icon fill, not text — 3.30:1 clears the 3:1 non-text bar. contrast-exempt-non-text
          isVerified ? 'text-brand' : 'text-text-muted',
        )}
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1">
        <div className="mb-0.5 flex items-center gap-2">
          <p className="font-body text-text text-[13px] font-semibold">{title}</p>
          {isVerified && (
            <span className="font-body text-success-text-on-bg rounded-full bg-[rgba(74,124,47,0.1)] px-2 py-0.5 text-[11px] font-semibold">
              Verified
            </span>
          )}
        </div>
        <p className="text-[12px]" style={{ color: 'var(--color-text-muted)' }}>
          {description}
        </p>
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
  const navigate = useNavigate()
  const [showPhoneInput, setShowPhoneInput] = useState(false)
  const [phoneNumber, setPhoneNumber] = useState('')

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    onComplete({})
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold" style={{ color: 'var(--color-text)' }}>
          Verify your identity
        </h2>
        <p className="mt-1 text-sm" style={{ color: 'var(--color-text-muted)' }}>
          You can complete these later.
        </p>
      </div>

      <div className="space-y-3">
        <VerificationCard
          icon={Mail}
          title="Email"
          description="Your email address has been automatically verified at signup"
          isVerified
        />

        <VerificationCard
          icon={Phone}
          title="Phone"
          description="Add your mobile number to receive SMS notifications and increase trust"
          onStart={() => setShowPhoneInput(true)}
        />

        {showPhoneInput && (
          <div className="ml-14 space-y-2">
            <Input
              label="Mobile number"
              type="tel"
              placeholder="+64 21 000 0000"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
            />
            <p className="text-[11px]" style={{ color: 'var(--color-text-subtle)' }}>
              Phone verification will be completed in your dashboard settings
            </p>
          </div>
        )}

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
          title="Farm Photos"
          description="Upload photos of your farm to build authenticity with candidates"
          onStart={() => navigate('/dashboard/employer/verification/photos')}
        />
      </div>

      <div
        className="rounded-12 p-4 text-[12px]"
        style={{ backgroundColor: 'var(--color-warn-bg)', color: 'var(--color-brand-900)' }}
      >
        <strong>You can complete verification later</strong> — access verification settings anytime
        from your employer dashboard. More verified methods means more trust from candidates.
      </div>

      <div className="flex justify-between pt-2">
        {onBack && (
          <Button type="button" variant="ghost" size="md" onClick={onBack}>
            Back
          </Button>
        )}
        <Button type="submit" variant="primary" size="md" className={onBack ? '' : 'ml-auto'}>
          Continue — you can complete verification later
        </Button>
      </div>
    </form>
  )
}
