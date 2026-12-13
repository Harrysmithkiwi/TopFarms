import {
  LayoutDashboard,
  Search,
  FileText,
  Bookmark,
  User,
  FolderOpen,
  type LucideIcon,
} from 'lucide-react'

/**
 * THE seeker navigation — single source of truth.
 *
 * Before this file existed there were three drifting copies: Nav.tsx said
 * "Find Work", Sidebar.tsx said "Find Jobs", ShellNav.tsx said "Find work",
 * and the mobile slide-out showed a subset that left Dashboard, Saved and
 * Profile unreachable on a phone. One label per intent (CLAUDE.md (Design)) means
 * one list, consumed everywhere: Sidebar, Nav, ShellNav, MobileBottomNav.
 *
 * `primary` marks the five items that fit a phone bottom bar; the rest are
 * secondary surfaces reached from the sidebar / slide-out menu.
 */
export interface SeekerNavItem {
  to: string
  label: string
  icon: LucideIcon
  primary: boolean
  /** Other route prefixes this item owns, e.g. Saved also owns saved searches. */
  also?: string[]
}

export const SEEKER_NAV: SeekerNavItem[] = [
  { to: '/dashboard/seeker', label: 'Home', icon: LayoutDashboard, primary: true },
  { to: '/jobs', label: 'Find work', icon: Search, primary: true },
  { to: '/dashboard/seeker/applications', label: 'Applications', icon: FileText, primary: true },
  { to: '/dashboard/seeker/saved', label: 'Saved', icon: Bookmark, primary: true, also: ['/dashboard/seeker/saved-searches'] },
  { to: '/dashboard/seeker/profile', label: 'Profile', icon: User, primary: true },
  { to: '/dashboard/seeker/documents', label: 'Documents', icon: FolderOpen, primary: false },
]

export const SEEKER_NAV_PRIMARY = SEEKER_NAV.filter((i) => i.primary)

/**
 * Is this nav item the current section? A dashboard root matches exactly (else Home
 * would light up everywhere); every other item matches its own path and anything
 * below it, plus its `also` prefixes. `/dashboard/seeker/saved-searches` is not under
 * `/dashboard/seeker/saved`, which is why Saved needs `also`, and why this compares
 * whole path segments rather than string prefixes.
 */
export function isNavItemActive(item: { to: string; also?: string[] }, pathname: string): boolean {
  const under = (p: string) => pathname === p || pathname.startsWith(p + '/')
  // A dashboard root matches itself exactly (else it would light everywhere), plus its `also`.
  if (/^\/dashboard\/(seeker|employer)$/.test(item.to))
    return pathname === item.to || (item.also ?? []).some(under)
  return [item.to, ...(item.also ?? [])].some(under)
}
