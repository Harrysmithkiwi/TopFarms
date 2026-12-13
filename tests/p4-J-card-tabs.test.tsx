/**
 * Phase 4 ticket J — audit S4. Details / My match / Apply were plain buttons with the active
 * one shown only by colour. They are now WAI-ARIA tabs, the pattern Wave 4 used on the seeker
 * home (SeekerDashboard.tsx): roles, aria-selected, roving tabindex, Arrow/Home/End.
 */
import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { ExpandableCardTabs } from '@/components/ui/ExpandableCardTabs'
import type { JobListing, SeekerMatch } from '@/types/domain'

// The match tab only appears with a match. Words only since L-10.
const MATCH: SeekerMatch = {
  job_id: 'job-1',
  band: 'good',
  dimensions: {},
  blockers: [],
  has_explanation: false,
}

const JOB = { id: 'job-1', title: 'Herd manager', description_overview: 'Milk cows.' } as JobListing

function renderTabs(props: Partial<Parameters<typeof ExpandableCardTabs>[0]> = {}) {
  return render(
    <MemoryRouter>
      <ExpandableCardTabs
        job={JOB}
        match={MATCH}
        isLoggedIn
        appliedStatus={null}
        onApply={async () => {}}
        {...props}
      />
    </MemoryRouter>,
  )
}

describe('ExpandableCardTabs is a tablist', () => {
  it('exposes tabs with one selected and a labelled panel', () => {
    renderTabs()
    expect(screen.getByRole('tablist')).toBeInTheDocument()
    const tabs = screen.getAllByRole('tab')
    expect(tabs.map((t) => t.textContent)).toEqual(['Details', 'My match', 'Apply'])
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true')
    expect(tabs[0]).toHaveAttribute('tabindex', '0')
    expect(tabs[1]).toHaveAttribute('tabindex', '-1')
    expect(screen.getByRole('tabpanel', { name: 'Details' })).toBeInTheDocument()
  })

  it('moves with the arrow keys, Home and End', () => {
    renderTabs()
    const [details] = screen.getAllByRole('tab')
    fireEvent.keyDown(details, { key: 'ArrowRight' })
    expect(screen.getByRole('tab', { name: 'My match' })).toHaveAttribute('aria-selected', 'true')
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'My match' }))
    fireEvent.keyDown(document.activeElement!, { key: 'End' })
    expect(screen.getByRole('tab', { name: 'Apply' })).toHaveAttribute('aria-selected', 'true')
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' })
    expect(screen.getByRole('tab', { name: 'Details' })).toHaveAttribute('aria-selected', 'true')
  })

  it('falls back to Details when the selected tab disappears', () => {
    const { rerender } = renderTabs()
    fireEvent.click(screen.getByRole('tab', { name: 'Apply' }))
    rerender(
      <MemoryRouter>
        <ExpandableCardTabs
          job={JOB}
          match={MATCH}
          isLoggedIn
          appliedStatus="applied"
          onApply={async () => {}}
        />
      </MemoryRouter>,
    )
    expect(screen.queryByRole('tab', { name: 'Apply' })).not.toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Details' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tabpanel', { name: 'Details' })).toBeInTheDocument()
  })

  it('two cards for the same job do not share ids (ResultsArea mounts twice)', () => {
    const { container } = render(
      <MemoryRouter>
        {[0, 1].map((i) => (
          <ExpandableCardTabs
            key={i}
            job={JOB}
            match={MATCH}
            isLoggedIn
            appliedStatus={null}
            onApply={async () => {}}
          />
        ))}
      </MemoryRouter>,
    )
    const ids = [...container.querySelectorAll('[id]')].map((e) => e.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('"See the full breakdown" is a 44px target', () => {
    renderTabs()
    fireEvent.click(screen.getByRole('tab', { name: 'My match' }))
    expect(screen.getByRole('link', { name: /see the full breakdown/i }).className).toMatch(
      /\bmin-h-11\b/,
    )
  })
})
