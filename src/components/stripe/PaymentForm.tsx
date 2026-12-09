import { useState } from 'react'
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js'
import type { StripeElementsOptions } from '@stripe/stripe-js'
import { stripePromise } from '@/lib/stripe'
import { Button } from '@/components/ui/Button'

interface PaymentFormProps {
  clientSecret: string
  onSuccess: () => void
  onError: (message: string) => void
}

// Inner form component — must be inside Elements provider to use useStripe/useElements
function PaymentFormInner({
  onSuccess,
  onError,
}: {
  onSuccess: () => void
  onError: (message: string) => void
}) {
  const stripe = useStripe()
  const elements = useElements()
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!stripe || !elements) return

    setLoading(true)

    const result = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/jobs/payment-complete`,
      },
      redirect: 'if_required',
    })

    setLoading(false)

    if (result.error) {
      onError(result.error.message ?? 'Payment failed. Please try again.')
    } else {
      // Payment succeeded without redirect
      onSuccess()
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <PaymentElement />

      <Button
        type="submit"
        variant="primary"
        size="lg"
        disabled={!stripe || loading}
        className="mt-4 w-full"
      >
        {loading ? (
          <span className="flex items-center gap-2">
            <span
              className="h-4 w-4 animate-spin rounded-full border-[2px] border-white/60 border-t-transparent"
            />
            Processing...
          </span>
        ) : (
          'Pay now'
        )}
      </Button>
    </form>
  )
}

/**
 * Stripe Elements wrapper with PaymentElement.
 * Wraps inner form in Elements provider with TopFarms theme appearance.
 * On success (no redirect needed): calls onSuccess().
 * On error: calls onError(message) for inline display with retry.
 */
export function PaymentForm({ clientSecret, onSuccess, onError }: PaymentFormProps) {
  const options: StripeElementsOptions = {
    clientSecret,
    appearance: {
      theme: 'stripe',
      variables: {
        // Mirrors --color-brand, which moved to #15803D on 2026-08-25. Stripe Elements
        // cannot read a CSS variable, so this is a literal by necessity and has to be
        // updated by hand when the token moves.
        colorPrimary: '#15803D', // brand
        colorBackground: '#FFFFFF', // surface
        colorText: '#12241A', // text
        colorDanger: '#DC2626', // danger
        // Satoshi is served from our origin and cannot reach Stripe's iframe; system sans is the
        // honest fallback rather than naming a face that will never load there.
        fontFamily: 'ui-sans-serif, system-ui, sans-serif',
        borderRadius: '8px',
        spacingUnit: '4px',
      },
      rules: {
        '.Input': {
          borderColor: '#E5E8E2', // border
          boxShadow: 'none',
        },
        '.Input:focus': {
          borderColor: '#16A34A', // brand (focus border per Brand Spec §4 inputs)
          boxShadow: '0 0 0 2px rgba(22,163,74,0.2)',
        },
        '.Label': {
          fontSize: '13px',
          fontWeight: '500',
        },
      },
    },
  }

  return (
    <Elements stripe={stripePromise} options={options}>
      <PaymentFormInner onSuccess={onSuccess} onError={onError} />
    </Elements>
  )
}
