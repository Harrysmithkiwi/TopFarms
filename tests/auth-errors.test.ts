import { describe, it, expect } from 'vitest'
import { authErrorMessage } from '@/lib/authErrors'

// W1-login-14. Login used to put `result.error.message` straight into a toast, so a wrong
// password read "Invalid login credentials" — GoTrue's wording for a developer, with no next
// step for the person typing. These assert the behaviour the map owes: the raw string never
// reaches the screen, each known cause gets its own sentence, and an unknown cause still
// gets something a person can act on.
//
// The copy itself is not pinned word for word (an editorial pass should not go red). What is
// pinned: the raw string is gone, a next step is there, and the three known causes stay
// distinguishable from each other and from the fallback.

describe('authErrorMessage', () => {
  it('replaces "Invalid login credentials" with a sentence that names a next step', () => {
    const msg = authErrorMessage('Invalid login credentials')
    expect(msg).not.toMatch(/invalid login credentials/i)
    expect(msg).toMatch(/reset/i)
  })

  it('tells an unconfirmed account to use the link it was sent', () => {
    const msg = authErrorMessage('Email not confirmed')
    expect(msg).not.toMatch(/email not confirmed/i)
    expect(msg).toMatch(/link/i)
  })

  it('turns a rate limit into a wait, not a retry', () => {
    // Both wordings GoTrue uses. The exact server strings are unverified from here.
    for (const raw of [
      'For security purposes, you can only request this after 54 seconds.',
      'Email rate limit exceeded',
      'Request rate limit reached',
    ]) {
      const msg = authErrorMessage(raw)
      expect(msg).not.toMatch(/rate limit/i)
      expect(msg).toMatch(/wait|moment|minute/i)
    }
  })

  it('matches the cause inside a longer error string', () => {
    expect(authErrorMessage('AuthApiError: Invalid login credentials (400)')).toBe(
      authErrorMessage('Invalid login credentials'),
    )
  })

  // The two refusals a password reset actually hits (W1-reset-05). The generic line would be
  // a dead end here: the server will refuse the same password every time it is offered.
  it('tells someone reusing their current password to pick another', () => {
    const msg = authErrorMessage('New password should be different from the old password.')
    expect(msg).not.toMatch(/should be different from the old password/i)
    expect(msg).toMatch(/different/i)
  })

  it('says a refused password was too weak rather than that something went wrong', () => {
    for (const raw of [
      'Password is known to be weak and easy to guess, please choose a different one.',
      'weak_password',
    ]) {
      const msg = authErrorMessage(raw)
      // Not "breached": the same code covers the project's own length and character rules.
      expect(msg).toMatch(/weak/i)
      expect(msg).toMatch(/longer/i)
    }
  })

  it('keeps the known causes distinguishable from each other and the fallback', () => {
    const msgs = [
      authErrorMessage('Invalid login credentials'),
      authErrorMessage('Email not confirmed'),
      authErrorMessage('Email rate limit exceeded'),
      authErrorMessage('New password should be different from the old password.'),
      authErrorMessage('Password is known to be weak and easy to guess.'),
      authErrorMessage('Database error granting user'),
    ]
    expect(new Set(msgs).size).toBe(6)
  })

  it('falls back to a generic sentence for an unknown cause, and for none at all', () => {
    const generic = authErrorMessage('Database error granting user')
    expect(generic).not.toMatch(/database/i)
    expect(generic).toMatch(/try again/i)
    expect(authErrorMessage(undefined)).toBe(generic)
    expect(authErrorMessage('')).toBe(generic)
    expect(authErrorMessage(null)).toBe(generic)
  })
})
