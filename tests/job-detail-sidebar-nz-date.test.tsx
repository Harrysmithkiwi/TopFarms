import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { JobDetailSidebar } from '@/components/ui/JobDetailSidebar'
import type { JobListing } from '@/types/domain'

// The job page is server-rendered on Vercel, which runs in UTC. expires_at is a timestamptz
// set to publish time + 30 days, so a listing published before 1pm NZ time closes on the
// previous UTC day. The sidebar formatted without a zone: the server printed one date, the
// browser another, and the hydration swapped them in front of the worker.

let tz: string | undefined
beforeAll(() => {
  tz = process.env.TZ
  process.env.TZ = 'UTC'
})
afterAll(() => {
  process.env.TZ = tz
})

describe('JobDetailSidebar dates are New Zealand dates on any server', () => {
  it('prints the NZ closing day for an expiry that falls on the previous UTC day', () => {
    // 21:00 UTC on 12 Jan is 10:00 NZDT on 13 Jan.
    const job = {
      id: 'j1', title: 'Herd Manager', contract_type: 'permanent',
      salary_min: null, salary_max: null,
      expires_at: '2027-01-12T21:00:00Z', start_date: '2027-02-01',
    } as unknown as JobListing
    const { container } = render(
      <MemoryRouter>
        <JobDetailSidebar
          job={job}
          farm={{ id: 'e1', farm_name: 'UAT Station', region: 'Waikato' } as never}
          similarJobs={[]}
          isSaved={false}
          onSaveToggle={() => {}}
          onShare={() => {}}
        />
      </MemoryRouter>,
    )
    const text = container.textContent?.replace(/\s+/g, ' ') ?? ''
    expect(text).toContain('Applications close 13 Jan 2027')
    expect(text).toContain('Starts 1 Feb 2027')
  })
})
