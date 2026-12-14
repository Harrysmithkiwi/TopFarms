import Stripe from 'https://esm.sh/stripe@14'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

// Deno has no synchronous crypto: the esm.sh denonext build of stripe wires
// SubtleCryptoProvider as the default, and sync constructEvent() THROWS
// unconditionally ("SubtleCryptoProvider cannot be used in a synchronous
// context") — meaning the previous code 400'd EVERY event, valid or not.
// Proven empirically 2026-06-10 (deno 2.7.14, stripe 14.25.0). Always use
// constructEventAsync with this provider under Deno.
const cryptoProvider = Stripe.createSubtleCryptoProvider()

Deno.serve(async (req) => {
  const signature = req.headers.get('stripe-signature')
  const body = await req.text()

  if (!signature) {
    return new Response(JSON.stringify({ error: 'Missing stripe-signature header' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const stripeSecretKey = Deno.env.get('STRIPE_SECRET_KEY')
  const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET')

  if (!stripeSecretKey || !webhookSecret) {
    console.error('Missing Stripe environment variables')
    return new Response(JSON.stringify({ error: 'Stripe not configured' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const stripe = new Stripe(stripeSecretKey, {
    apiVersion: '2024-06-20',
  })

  let event: Stripe.Event

  try {
    event = await stripe.webhooks.constructEventAsync(
      body,
      signature,
      webhookSecret,
      undefined,
      cryptoProvider,
    )
  } catch (err) {
    console.error('Webhook signature verification failed:', err)
    return new Response(JSON.stringify({ error: 'Webhook signature verification failed' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  // Create Supabase service role client
  const supabaseClient = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
  )

  if (event.type === 'payment_intent.succeeded') {
    const pi = event.data.object as Stripe.PaymentIntent
    const { job_id, tier, employer_id } = pi.metadata

    if (!job_id || !tier || !employer_id) {
      console.error('Missing metadata in payment intent:', pi.id)
      // Return 200 to prevent Stripe from retrying — we can't process without metadata
      return new Response(JSON.stringify({ received: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // Idempotency check: query listing_fees by stripe_payment_id
    const { data: existingFee, error: checkError } = await supabaseClient
      .from('listing_fees')
      .select('id')
      .eq('stripe_payment_id', pi.id)
      .maybeSingle()

    if (checkError) {
      console.error('Error checking for existing listing fee:', checkError)
      return new Response(JSON.stringify({ error: 'Database error' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    if (existingFee) {
      // Already processed — idempotency guard, skip duplicate
      console.log('Duplicate webhook event for payment intent:', pi.id, '— skipping')
      return new Response(JSON.stringify({ received: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const tierNum = Number(tier)
    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + 30)

    // Insert listing_fee record
    const { error: feeError } = await supabaseClient.from('listing_fees').insert({
      job_id,
      employer_id,
      tier: tierNum,
      amount_nzd: pi.amount,
      stripe_payment_id: pi.id,
      paid_at: new Date().toISOString(),
    })

    if (feeError) {
      console.error('Error inserting listing fee:', feeError)
      return new Response(JSON.stringify({ error: 'Failed to record listing fee' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // Activate the job: status='active', listing_tier, expires_at=+30 days
    const { error: updateError } = await supabaseClient
      .from('jobs')
      .update({
        status: 'active',
        listing_tier: tierNum,
        expires_at: expiresAt.toISOString(),
      })
      .eq('id', job_id)

    if (updateError) {
      console.error('Error activating job:', updateError)
      return new Response(JSON.stringify({ error: 'Failed to activate job' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    console.log('Job activated successfully:', job_id)
  }

  // ─── Placement invoice lifecycle (Phase 2 Task 2.4) ─────────────────────────
  // paid_at is what makes an aged-debtors list answerable from SQL. confirmed_at
  // means "invoice created"; paid_at means "money arrived". The pre-Phase-2 handler
  // compared stripe_invoice_id === invoice.id as its "duplicate" guard — but
  // create-placement-invoice writes that id at CREATION, so the guard fired on the
  // first real payment event and paid state was never recordable. Idempotency now
  // keys on paid_at itself.
  //
  // invoice.paid also fires for an invoice marked paid out of band (bank transfer), which
  // payment_succeeded does not; both record paid_at the same way, idempotent on paid_at.
  // invoice.voided records stripe_invoice_status 'void' (migration 122).
  const paidEvent = event.type === 'invoice.payment_succeeded' || event.type === 'invoice.paid'
  if (
    paidEvent ||
    event.type === 'invoice.payment_failed' ||
    event.type === 'invoice.marked_uncollectible' ||
    event.type === 'invoice.voided'
  ) {
    const invoice = event.data.object as Stripe.Invoice
    const { application_id } = invoice.metadata ?? {}

    if (!application_id) {
      console.log(
        'Invoice event without application_id metadata — skipping (not a placement fee invoice)',
      )
      return new Response(JSON.stringify({ received: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const { data: existingPf, error: checkError } = await supabaseClient
      .from('placement_fees')
      .select('id, paid_at, stripe_invoice_id')
      .eq('application_id', application_id)
      .maybeSingle()

    if (checkError) {
      console.error('Error checking placement fee:', checkError)
      return new Response(JSON.stringify({ error: 'Database error' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // M4: money arrived for an invoice no placement fee records — create-placement-invoice's
    // reconciliation_required case. Record it where the admin Revenue page lists it
    // (admin_billing_flags, migration 122). Before the paid write, and a 500 on failure, so a
    // Stripe retry cannot skip it.
    if (paidEvent && existingPf?.stripe_invoice_id !== invoice.id) {
      const { error: unmatchedErr } = await supabaseClient.from('stripe_unmatched_invoices').upsert(
        {
          stripe_invoice_id: invoice.id,
          application_id,
          event_type: event.type,
          amount_paid: invoice.amount_paid,
        },
        { onConflict: 'stripe_invoice_id', ignoreDuplicates: true },
      )
      if (unmatchedErr) {
        console.error('Failed to record unmatched paid invoice:', invoice.id, unmatchedErr)
        return new Response(JSON.stringify({ error: 'Failed to record unmatched invoice' }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        })
      }
      console.error('Paid invoice has no matching placement fee — flagged for admin:', invoice.id)
    }

    if (!existingPf) {
      console.error('No placement_fee found for application_id:', application_id)
      return new Response(JSON.stringify({ received: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    if (paidEvent) {
      if (existingPf.paid_at) {
        console.log('Duplicate payment webhook for application:', application_id, '— skipping')
        return new Response(JSON.stringify({ received: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }
      const { error: paidErr } = await supabaseClient
        .from('placement_fees')
        .update({ paid_at: new Date().toISOString(), stripe_invoice_status: 'paid' })
        .eq('id', existingPf.id)
      if (paidErr) {
        console.error('Failed to record paid_at:', paidErr)
        return new Response(JSON.stringify({ error: 'Failed to record payment' }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        })
      }
      console.log('Invoice PAID for application:', application_id)
    } else {
      // payment_failed / marked_uncollectible / voided: record status only. paid_at stays
      // NULL — a failed invoice is still owed; an uncollectible one is written off
      // by the admin, not by Stripe; a voided one is cancelled and owes nothing.
      const status =
        event.type === 'invoice.payment_failed'
          ? 'payment_failed'
          : event.type === 'invoice.voided'
            ? 'void'
            : 'uncollectible'
      // Audit F-06. `.is('paid_at', null)` is the whole fix. Stripe delivers events out of
      // order and retries them, so a late `payment_failed` — or a replayed one — could
      // overwrite the status of an invoice that HAS been paid. The fee then counted as paid
      // (paid_at set) and as written off (status uncollectible) at the same time, and the
      // revenue reconciliation reads both.
      //
      // A filter rather than a thrown error on purpose: this makes the stale event a no-op and
      // returns 200, where raising would make Stripe retry the same doomed event indefinitely.
      // Migration 096 adds the CHECK that catches any other writer.
      const { data: updated, error: statusErr } = await supabaseClient
        .from('placement_fees')
        .update({ stripe_invoice_status: status })
        .eq('id', existingPf.id)
        .is('paid_at', null)
        .select('id')
      if (statusErr) {
        console.error(`Failed to record invoice status ${status}:`, statusErr)
        return new Response(JSON.stringify({ error: 'Failed to record invoice status' }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        })
      }
      if (!updated || updated.length === 0) {
        // Not an error, and worth seeing: a failure event arrived for an invoice already
        // recorded as paid. Silently discarding it would hide a genuine ordering problem.
        console.log(
          `Ignored ${status} event for an already-paid fee — application:`,
          application_id,
        )
      } else {
        console.log(`Invoice ${status} for application:`, application_id)
      }
    }
  }

  // Refunds and disputes (charge.refunded, charge.dispute.*) are handled by hand in Stripe during
  // the pilot: logged here so they show in the function logs, and nothing is written.
  if (event.type === 'charge.refunded' || event.type.startsWith('charge.dispute.')) {
    console.log(`Stripe ${event.type} received — handled manually in the pilot, no write`)
  }

  // Return 200 for all events (including unhandled ones)
  return new Response(JSON.stringify({ received: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
})
