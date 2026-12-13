# Wave 4 · Seeker portal: spec
Inputs: `audit/wave-4.md` (74 rows, a floor), `carry-in.md`, DECISIONS P4-0/P4-1, `research/design-sources-plan.md` §Wave 4 (Emil fix-layout-shift for lists, Beautiful UI task rows, AffectUI empty state, ibelick "one clear next action", concentric radius).

What "brilliant" means here: a worker opens the portal and sees, in order, what's new for them (matches, application changes), then what to do next. It never grades them with numbers or red bars. Every list holds its shape while loading, says plainly when it's empty, and recovers from errors without flashing "nothing here".

Tickets (one agent each, no shared files):
- **A · match UI:** ExpandableCardTabs, MatchBreakdown, ProgressBar, the JobSearch sort label (W4-match-01/02/05/06, profile-strength grading).
- **B · shell:** DashboardLayout, Sidebar, MobileBottomNav, seekerNav, AccessDenied, FilterSidebar (W4-shell-*, the dead isMobile branch, saved-amber).
- **C · dashboard:** SeekerDashboard (heading, priority order, the training card lower, states).
- **D · lists:** MyApplications, SavedJobs, SavedSearches (retry pattern, the SavedSearches error state P0, "Browse jobs" → "Find work", skeleton shapes).
- **E · documents and profile:** SeekerDocuments, SeekerProfile.
