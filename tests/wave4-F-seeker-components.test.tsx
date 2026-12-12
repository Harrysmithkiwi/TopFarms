/**
 * Wave 4 ticket F — seeker components no other ticket owned.
 *
 * MyApplicationsSidebar: the worker is never graded (v11 §1.4, W4-apps-03/04).
 * No %, no progress bar, no warn/danger colour on the profile nudge, no "match
 * score" wording, at any strength. ApplicationCard / FarmResponseIndicator: no
 * `italic` (Satoshi ships no italic face, W4-apps-13), no "Job Listing"
 * fallback that links to a dead job (W4-apps-09).
 */
import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { MyApplicationsSidebar } from '@/components/ui/MyApplicationsSidebar'
import { ApplicationCard } from '@/components/ui/ApplicationCard'

function sidebar(profileStrength: number) {
  return render(
    <MemoryRouter>
      <MyApplicationsSidebar
        statusCounts={{ applied: 2 }}
        totalCount={2}
        activeFilter="all"
        onFilterChange={() => {}}
        savedJobs={[{ job_id: 'j1', title: 'Herd manager', farm_name: 'Rata Farm' }]}
        profileStrength={profileStrength}
        onRemoveSavedJob={() => {}}
      />
    </MemoryRouter>,
  )
}

describe('MyApplicationsSidebar never grades the worker', () => {
  it.each([0, 49, 50, 79, 80, 100])('strength %i: no %, bar, score copy or alarm colour', (n) => {
    const { container } = sidebar(n)
    const html = container.innerHTML
    expect(html).not.toMatch(/\d+\s*%/)
    expect(html).not.toMatch(/--color-(danger|warn)/)
    // The Interview legend dot keeps bg-warn-text-on-bg: a status colour beside its
    // label, not a grade. Anything else warn/danger fails.
    expect(html).not.toMatch(/\b(text|bg|fill|border)-(danger|warn)\b(?!-text-on-bg)/)
    expect(html).not.toMatch(/match score/i)
    expect(container.querySelector('[role="progressbar"]')).toBeNull()
    expect(container.querySelector('[style*="width"]')).toBeNull()
  })

  it('offers a next step while the profile is incomplete, and nothing once complete', () => {
    sidebar(50)
    expect(screen.getByRole('link', { name: 'Finish your profile' })).toHaveAttribute(
      'href',
      '/dashboard/seeker/profile',
    )
  })

  it('hides the nudge at 100', () => {
    sidebar(100)
    expect(screen.queryByRole('link', { name: 'Finish your profile' })).toBeNull()
  })

  it('filter pills announce their state; remove control names its job', () => {
    sidebar(50)
    const group = screen.getByRole('group', { name: 'Filter applications' })
    expect(within(group).getByRole('button', { name: 'All' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(within(group).getByRole('button', { name: 'Active' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    expect(screen.getByRole('button', { name: 'Remove Herd manager from saved jobs' })).toBeTruthy()
  })
})

const app = {
  id: 'app-1',
  job_id: 'job-1',
  seeker_id: 'sp-1',
  status: 'applied' as const,
  created_at: '2026-08-28T00:00:00Z',
  viewed_at: null,
}

describe('ApplicationCard', () => {
  it('has no italic class anywhere (Satoshi has no italic face)', () => {
    const { container } = render(
      <MemoryRouter>
        {/* @ts-expect-error jobs omitted: the RLS-hidden case */}
        <ApplicationCard application={{ ...app, jobs: null }} />
      </MemoryRouter>,
    )
    expect(screen.getByText('Not yet viewed')).toBeTruthy()
    expect(container.querySelector('.italic')).toBeNull()
  })

  it('a hidden job reads as removed and does not link to a dead listing', () => {
    render(
      <MemoryRouter>
        {/* @ts-expect-error jobs omitted: the RLS-hidden case */}
        <ApplicationCard application={{ ...app, jobs: null }} />
      </MemoryRouter>,
    )
    expect(screen.getByText('This listing has been removed')).toBeTruthy()
    expect(screen.queryByText('Job Listing')).toBeNull()
    expect(screen.queryByRole('link')).toBeNull()
  })
})
