# Wave 6 · Admin portal: spec
Inputs: `audit/wave-6.md` (90 rows, a floor), DECISIONS P4-0/P4-1, `research/design-sources-plan.md` §Wave 6. GOAL: fix keyboard access on AdminTable rows (`AdminTable.tsx:343-356`) and add a skip link; Virtuoso is a hard stop and not needed.

What "brilliant" means here: the operator can work the whole admin from the keyboard, every table says plainly whether it is loading, empty or broken, and a number on a KPI card is never ambiguous about its period.

Tickets (one agent each, no shared files):
- **A · shell:** AdminTable, AdminLayout, AdminSidebar, DrawerShell, KpiCard, ProfileDrawer, tremor AreaChart/BarChart (skip link, row keyboard, drawer focus).
- **B · briefing, analytics, revenue:** DailyBriefing, AdminAnalytics, AdminRevenue.
- **C · lists:** EmployerList, SeekerList, JobsManagement, PlacementPipeline, AdminDocumentsQueue, AdminSkillCoverage.
- **D · leads:** AdminLeadsStaging, AdminSeekerStaging, AdminLeadsOutreach, AdminLeads, LeadsWorklist, LeadsFunnel, LeadContact, AdminNotesField.
