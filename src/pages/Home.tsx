import { PublicShell } from '@/components/shell/PublicShell'
import { HomeC } from '@/components/landing/HomeC'

// v3.0 landing: concept C, the gate and the board (DECISIONS P3-3, ticket 08). The sections
// live in HomeC; this file is the route, and PublicShell supplies the nav, the footer, the
// cream ground and the skip link, all already on v3.0.
//
// What this replaces: the v14/v12 page of 2026-08-24 — a split hero with a mock job board,
// the four-claim feature strip, "Recruitment built for agriculture", the split cards and the
// type-only close. Its two invented previews went with it (P3-6 §2): the hero's four made-up
// farms with "Strong match" chips, and the dashboard cards reading "12 applicants" and
// "3 shortlisted, 2 interviewing". V12Sections and V12Roles were deleted with it; V12Kit
// survives because Pricing, ForEmployers, NotFound and the legal pages still use it.
//
// The board inside HomeC runs the same live query the page has always run and renders its
// honest empty state while prod holds zero active jobs.

export function Home() {
  return (
    <PublicShell>
      <HomeC />
    </PublicShell>
  )
}
