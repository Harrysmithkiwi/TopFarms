import { supabase } from '@/lib/supabase'

/**
 * The employer pipeline's gated moves: shortlist (fee) and hire (invoice).
 *
 * The one hire path. Both the applicants board ("Hire") and the Mark as filled popup come
 * through here, so a hire always raises exactly one placement invoice and always moves the
 * application along the only edge 097 allows: offered -> hired.
 *
 * Order matters and is the module's interface:
 *   1. create-placement-invoice (Stripe invoice + seeker email; idempotent per application)
 *   2. applications.status = 'hired' (097 guard: offered -> hired, employer only)
 * If 1 fails nothing is written. If 2 fails the invoice exists and a retry is safe: the
 * function returns already_confirmed and hired -> hired is a no-op in the guard.
 */
export async function hireApplicant(
  applicationId: string,
  opts: { rating?: number | null; fee?: { tier: string; amount: number } } = {},
): Promise<void> {
  // fee_tier / amount_nzd are display values the function only uses for tamper logging;
  // it derives the real fee from the acknowledged snapshot.
  const { error } = await supabase.functions.invoke('create-placement-invoice', {
    body: {
      application_id: applicationId,
      fee_tier: opts.fee?.tier,
      amount_nzd: opts.fee?.amount,
      rating: opts.rating ?? null,
    },
  })
  if (error) throw error

  const { error: statusErr } = await supabase
    .from('applications')
    .update({ status: 'hired' })
    .eq('id', applicationId)
  if (statusErr) throw statusErr
}

/**
 * Shortlisting releases the worker's contact details, so it is gated on the placement fee:
 *   1. acknowledge-placement-fee (writes placement_fees via service role; idempotent per application)
 *   2. applications.status = 'shortlisted'
 * If 1 fails nothing is written. If 2 fails the fee row exists and a retry is safe: the function
 * finds the existing row. Moved here from ApplicantDashboard so the order is tested.
 */
export async function shortlistApplicant(
  applicationId: string,
  fee: { tier: string; amount: number },
): Promise<void> {
  // Display values only; the server derives the real fee from the job row (Phase 2 Task 2.1).
  const { error } = await supabase.functions.invoke('acknowledge-placement-fee', {
    body: { application_id: applicationId, fee_tier: fee.tier, amount_nzd: fee.amount },
  })
  if (error) throw error

  const { error: statusErr } = await supabase
    .from('applications')
    .update({ status: 'shortlisted' })
    .eq('id', applicationId)
  if (statusErr) throw statusErr
}

/** Which step of fillJob failed. 'fill' means the hire (and its invoice) already went through. */
export class FillJobError extends Error {
  constructor(
    readonly stage: 'hire' | 'fill',
    readonly reason: unknown,
  ) {
    super(`fillJob failed at ${stage}`)
  }
}

/**
 * Close a listing. `pick` is the TopFarms applicant hired for it, or null for someone hired
 * outside TopFarms. An `offered` pick is hired first through hireApplicant; a `hired` pick
 * (hired on the board, or a retry after a failed fill) only fills the job. Any other status
 * is refused here and by mark_job_filled (120).
 *
 * The applicant is hired before the job flips to filled so notify-job-filled, fired by the
 * on_job_filled trigger, does not send the hired person a "this job is filled" email.
 */
export async function fillJob(
  jobId: string,
  pick: { id: string; status: string } | null,
): Promise<void> {
  if (pick && pick.status !== 'offered' && pick.status !== 'hired') {
    throw new FillJobError('hire', new Error(`Applicant is ${pick.status}, not offered`))
  }
  if (pick?.status === 'offered') {
    try {
      await hireApplicant(pick.id)
    } catch (e) {
      throw new FillJobError('hire', e)
    }
  }
  const { error } = await supabase.rpc('mark_job_filled', {
    p_job_id: jobId,
    p_applicant_id: pick?.id ?? null,
  })
  if (error) throw new FillJobError('fill', error)
}
