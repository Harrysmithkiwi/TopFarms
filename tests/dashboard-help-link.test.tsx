/**
 * Every signed-in screen offers a way to ask for help: one quiet mailto line at the foot of
 * DashboardLayout, the shell seeker and employer screens share. Rendered for real here (most
 * dashboard tests mock the layout away).
 */
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'

vi.mock('@/components/layout/Nav', () => ({ Nav: () => <nav aria-label="Main" /> }))
vi.mock('@/components/layout/Sidebar', () => ({ Sidebar: () => <aside /> }))
vi.mock('@/components/layout/MobileBottomNav', () => ({ MobileBottomNav: () => null }))

import { DashboardLayout } from '@/components/layout/DashboardLayout'

describe('help link in the signed-in shell', () => {
  it.each([false, true])('is in the main landmark (hideSidebar=%s)', (hideSidebar) => {
    render(
      <MemoryRouter>
        <DashboardLayout hideSidebar={hideSidebar}>
          <p>Screen</p>
        </DashboardLayout>
      </MemoryRouter>,
    )
    const link = screen.getByRole('link', { name: 'hello@topfarms.co.nz' })
    expect(link).toHaveAttribute('href', 'mailto:hello@topfarms.co.nz')
    expect(screen.getByRole('main')).toContainElement(link)
    expect(link.parentElement).toHaveTextContent('Questions? hello@topfarms.co.nz')
    // A focus ring that paints (Tailwind v4: never outline-none in front of it).
    expect(link.className).toMatch(/focus-visible:outline-2/)
    expect(link.className).not.toMatch(/outline-none/)
  })
})
