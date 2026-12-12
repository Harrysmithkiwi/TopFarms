/**
 * GoTrue's auth errors are written for whoever wrote the call, not for whoever is signing in.
 * "Invalid login credentials" went straight into a toast on /login (W1-login-14) and into the
 * admin sign-in's error box (W1-admin-09): a developer's string with no next step. This maps
 * the three causes a person actually hits to a sentence that says what to do, and sends
 * everything else to one generic line.
 *
 * Substring and case-insensitive on purpose, so a wrapped or re-cased message ("AuthApiError:
 * Invalid login credentials") still matches instead of falling through to the generic line.
 */
const KNOWN: ReadonlyArray<readonly [RegExp, string]> = [
  [
    /invalid login credentials|invalid email or password/i,
    'That email and password don’t match an account. Check them, or reset your password.',
  ],
  [
    /email not confirmed|email_not_confirmed/i,
    'Your email address isn’t confirmed yet. Open the link we sent you, then sign in.',
  ],
  [
    // "For security purposes, you can only request this after 54 seconds." is the wording on
    // the per-address throttle; "Email rate limit exceeded" is the project-wide one. Unverified
    // against a live server from here, so the pattern is deliberately loose.
    /rate limit|too many requests|only request this after|over_email_send_rate_limit/i,
    'Too many attempts just now. Wait a moment and try again.',
  ],
  // The two GoTrue refuses a password reset with (error codes `same_password` and
  // `weak_password`, auth-js error-codes.d.ts:6). Without these the reset form sends both to
  // the generic line, which on a password form is a dead end: the person is told to try
  // again by a server that will refuse the same password every time.
  //
  // The prose patterns are from recall and UNVERIFIED against a live server, like the rate
  // limit above, so they are loose. `weak_password` covers leaked-password protection AND
  // the project's own length and character rules, so the copy names neither cause — saying
  // "breached" would be wrong for half of them.
  [
    /same_password|different from the old password/i,
    'That is your current password. Choose a different one.',
  ],
  [
    /weak_password|known to be weak|easy to guess/i,
    'That password was refused as too weak. Try a longer one that you have not used elsewhere.',
  ],
]

// Also what Login's catch shows, where the cause is as likely to be the person's connection
// as anything of ours. It does not say whose fault it is.
const GENERIC = 'Something went wrong. Please try again.'

/** A plain sentence for a person, from whatever GoTrue said. */
export function authErrorMessage(raw?: string | null): string {
  if (!raw) return GENERIC
  for (const [pattern, message] of KNOWN) if (pattern.test(raw)) return message
  return GENERIC
}
