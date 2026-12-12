import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import { Pending, SHOW_DELAY, MIN_VISIBLE } from '@/components/ui/Pending'
import { Button } from '@/components/ui/Button'

const ring = () => document.querySelector('svg.tf-spin')

afterEach(() => vi.useRealTimers())

describe('Pending (DECISIONS P4-1)', () => {
  it('announces at once but shows no spinner before the show delay', () => {
    vi.useFakeTimers()
    render(<Pending label="Loading jobs" />)
    expect(screen.getByRole('status')).toHaveTextContent('Loading jobs')
    expect(ring()).toBeNull()
    act(() => vi.advanceTimersByTime(SHOW_DELAY + 1))
    expect(ring()).not.toBeNull()
  })

  it('fast work never shows a spinner', () => {
    vi.useFakeTimers()
    const { rerender } = render(<Pending active label="Saving" />)
    act(() => vi.advanceTimersByTime(SHOW_DELAY - 50))
    rerender(<Pending active={false} label="Saving" />)
    act(() => vi.advanceTimersByTime(1000))
    expect(ring()).toBeNull()
  })

  it('once shown, holds for the minimum even if the work ends', () => {
    vi.useFakeTimers()
    const { rerender } = render(<Pending active label="Saving" />)
    act(() => vi.advanceTimersByTime(SHOW_DELAY + 1))
    rerender(<Pending active={false} label="Saving" />)
    act(() => vi.advanceTimersByTime(MIN_VISIBLE - 100))
    expect(ring()).not.toBeNull()
    act(() => vi.advanceTimersByTime(200))
    expect(ring()).toBeNull()
  })

  it('Button pending disables, is busy, and keeps its label', () => {
    render(<Button pending>Save and continue</Button>)
    const b = screen.getByRole('button', { name: 'Save and continue' })
    expect(b).toBeDisabled()
    expect(b).toHaveAttribute('aria-busy', 'true')
  })
})
