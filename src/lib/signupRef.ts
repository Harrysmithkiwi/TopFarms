// L-14 / Q56: one `?ref=` param, two readings.
// - An 8-hex or full UUID is a lead_staging id: lead attribution, unchanged (migration 082
//   matches `left(raw_user_meta_data->>'ref', 8)`). Its channel stays null: the lead row
//   already says where it came from, and guessing a channel would be invented data.
// - `fb`, `email`, `friend` are signup channels (Q50); anything else is `other`.
// - No ref is null on both sides, which is organic signup.
// handle_new_user (migration 113) coerces the channel again, so this is not the boundary.
export type SignupChannel = 'fb' | 'email' | 'friend' | 'other'

const LEAD_ID = /^[0-9a-f]{8}$|^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const CHANNELS: readonly string[] = ['fb', 'email', 'friend']

export function parseSignupRef(raw: string | null | undefined): {
  leadRef: string | null
  channel: SignupChannel | null
} {
  const ref = raw?.trim().toLowerCase()
  if (!ref) return { leadRef: null, channel: null }
  if (LEAD_ID.test(ref)) return { leadRef: ref, channel: null }
  return { leadRef: null, channel: CHANNELS.includes(ref) ? (ref as SignupChannel) : 'other' }
}
