import { useState } from 'react'
import { toast } from 'sonner'
import { Clock, Check } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { reportError } from '@/lib/observability'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import type { EmployerVerification } from '@/types/domain'

interface NzbnVerificationProps {
  // Audit F-11 (086): `employerId` is gone. The definer RPC derives the employer from
  // auth.uid(), so the caller can no longer point this component at another employer's row.
  // Same reasoning that removed the prop from PhoneVerification in 085.
  existingVerification: EmployerVerification | null
  onSuccess: () => void
}

/**
 * Inline NZBN (New Zealand Business Number) submission. Manual process: an admin reviews it.
 *
 * States: no submission (form) · pending · verified · rejected (notice + the same form).
 *
 * `nzbn_number` is not readable by the employer (067 column grants), so every state is
 * driven by `status`; the number shown on pending is the one typed in this session.
 */
export function NzbnVerification({ existingVerification, onSuccess }: NzbnVerificationProps) {
  const [nzbn, setNzbn] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)

  const status = existingVerification?.status

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (!/^\d{13}$/.test(nzbn)) {
      setError('An NZBN is 13 digits.')
      return
    }

    setLoading(true)
    try {
      // Audit F-11 (reopened 2026-08-17, migration 086): the upsert form was denied at plan
      // time (conflict keys land in DO UPDATE SET, `authenticated` holds no UPDATE). The
      // definer RPC hard-codes status='pending', so the admin queue still rules on every
      // identity claim.
      const { error: submitError } = await supabase.rpc('employer_submit_verification', {
        p_method: 'nzbn',
        p_nzbn: nzbn,
      })

      if (submitError) {
        // W5-verification-11: the raw Postgres message was shown to the employer.
        reportError('nzbn verification: submit', submitError)
        setError('We could not submit your NZBN. Check your connection and try again.')
        return
      }

      setSubmitted(true)
      toast.success('NZBN submitted for review')
      onSuccess()
    } finally {
      setLoading(false)
    }
  }

  if (status === 'verified') {
    return (
      <p className="font-body text-success-text-on-bg flex items-center gap-2 text-sm font-medium">
        <span
          className="bg-brand flex h-5 w-5 items-center justify-center rounded-full"
          aria-hidden="true"
        >
          <Check className="text-text-on-brand h-3 w-3 stroke-[3]" />
        </span>
        Business verified
      </p>
    )
  }

  if (submitted || status === 'pending') {
    return (
      <div className="flex items-start gap-2">
        <span
          className="bg-warn-bg mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full"
          aria-hidden="true"
        >
          <Clock className="text-warn-text-on-bg h-3 w-3" />
        </span>
        <div>
          <p className="font-body text-text text-sm font-bold">Pending review</p>
          <p className="font-body text-text-muted mt-0.5 text-sm">
            {submitted ? `NZBN ${nzbn} is with our team.` : 'Your NZBN is with our team.'} Your
            badge updates when they have checked it.
          </p>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-3">
      {status === 'rejected' && (
        <p className="font-body text-danger-text-on-bg text-sm">
          We could not verify the NZBN you sent. Check the number and submit it again.
        </p>
      )}
      <Input
        label="New Zealand Business Number"
        type="text"
        inputMode="numeric"
        autoComplete="off"
        maxLength={13}
        placeholder="9429000000000"
        value={nzbn}
        onChange={(e) => setNzbn(e.target.value.replace(/\D/g, ''))}
        required
        error={error ?? undefined}
        helperText="13 digits, from your entry on the NZBN register."
        className="font-mono"
      />
      {/* Input shows the error and ties it to the field; this announces it when it appears. */}
      <p role="alert" className="sr-only">
        {error}
      </p>
      <Button type="submit" size="sm" pending={loading} disabled={nzbn.length !== 13}>
        {status === 'rejected' ? 'Submit again' : 'Submit NZBN'}
      </Button>
    </form>
  )
}
