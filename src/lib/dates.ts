/**
 * The one date formatter for anything a person reads. TopFarms is a New Zealand product, and the
 * job pages are server-rendered on Vercel in UTC: a timestamp formatted without a zone prints the
 * previous day for anything before 1pm NZ, then hydration swaps it in the browser.
 * tests/job-detail-sidebar-nz-date.test.tsx runs under TZ=UTC to hold this.
 */
export function formatNzDate(iso: string, month: 'short' | 'long' = 'short'): string {
  return new Date(iso).toLocaleDateString('en-NZ', {
    day: 'numeric',
    month,
    year: 'numeric',
    timeZone: 'Pacific/Auckland',
  })
}
