/**
 * THE pay formatter (L-09, ruling A1). Nine local copies used to disagree on the suffix
 * ("pa", "/yr", "per year", none), and none of them knew a job could be paid by the hour, so
 * an hourly 28 read as $28 a year. Every pay figure on screen goes through here.
 *
 *   short: "$65k–80k/yr", "$28–32/hr", "From $65k/yr"   (cards, sidebars, filter labels)
 *   long:  "$65,000 to $80,000 per year", "$28 to $32 per hour"   (detail and previews)
 *
 * One figure when min equals max (a fixed rate). Returns null when no pay is stated, so each
 * caller keeps its own fallback ("Negotiable", or nothing). Locale is pinned: job detail is
 * server-rendered, and an ambient locale flickers on hydration.
 */
export type PayUnit = 'year' | 'hour'
export type PayStyle = 'short' | 'long'

const SUFFIX: Record<PayStyle, Record<PayUnit, string>> = {
  short: { year: '/yr', hour: '/hr' },
  long: { year: ' per year', hour: ' per hour' },
}

function figure(n: number, unit: PayUnit, style: PayStyle): string {
  // 55500 -> "55.5k": one decimal, dropped when whole, so a card never rounds a salary away.
  if (style === 'short' && unit === 'year' && n >= 1000) return `${Number((n / 1000).toFixed(1))}k`
  return n.toLocaleString('en-NZ')
}

export function formatPay(
  min: number | null | undefined,
  max: number | null | undefined,
  unit: PayUnit = 'year',
  style: PayStyle = 'short',
): string | null {
  const suffix = SUFFIX[style][unit]
  const f = (n: number) => figure(n, unit, style)
  if (min && max) {
    if (min === max) return `$${f(min)}${suffix}`
    return style === 'short' ? `$${f(min)}–${f(max)}${suffix}` : `$${f(min)} to $${f(max)}${suffix}`
  }
  if (min) return `From $${f(min)}${suffix}`
  if (max) return `Up to $${f(max)}${suffix}`
  return null
}
