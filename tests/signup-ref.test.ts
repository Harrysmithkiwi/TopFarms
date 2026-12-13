import { describe, it, expect } from 'vitest'
import { parseSignupRef } from '@/lib/signupRef'

// L-14 / Q56: one table, one row per case in the ticket's done_when.
describe('parseSignupRef', () => {
  it.each([
    ['fb', { leadRef: null, channel: 'fb' }],
    ['email', { leadRef: null, channel: 'email' }],
    ['friend', { leadRef: null, channel: 'friend' }],
    ['FB', { leadRef: null, channel: 'fb' }],
    ['junk', { leadRef: null, channel: 'other' }],
    [null, { leadRef: null, channel: null }],
    ['', { leadRef: null, channel: null }],
    // A lead id keeps today's attribution and sets no channel.
    ['3f2a9c1b', { leadRef: '3f2a9c1b', channel: null }],
    [
      '3F2A9C1B-0000-4000-8000-000000000001',
      { leadRef: '3f2a9c1b-0000-4000-8000-000000000001', channel: null },
    ],
  ] as const)('%s', (raw, expected) => {
    expect(parseSignupRef(raw)).toEqual(expected)
  })
})

describe('migration 113: signup metadata cannot grant admin', () => {
  it('only employer or seeker is taken from client metadata', async () => {
    const { readFileSync } = await import('node:fs')
    const sql = readFileSync('supabase/migrations/113_signup_ref_channel.sql', 'utf8')
    expect(sql).not.toMatch(/COALESCE\(NEW\.raw_user_meta_data->>'role'/)
    expect(sql).toMatch(/raw_user_meta_data->>'role' IN \('employer', 'seeker'\)/)
  })
})
