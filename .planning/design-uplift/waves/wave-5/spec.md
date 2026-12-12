# Wave 5 · Employer portal: spec
Inputs: `audit/wave-5.md` (105 rows, a floor), DECISIONS P4-0/P4-1, `research/design-sources-plan.md` §Wave 5, and the GOAL's "+ GST" lines (done ahead in the working tree: JobStep7Confirm, PlacementFeeModal, domain.ts comment).

What "brilliant" means here: an employer sees, at a glance, which listings need them and which people the engine matched, and can act on them with the keyboard as well as the mouse. Money is never ambiguous: every fee says "+ GST" and names its band.

Tickets (one agent each, no shared files):
- **A · dashboard:** EmployerDashboard, JobCard, TrainingDemandCard (archive confirm → Dialog, "Post a job", states).
- **B · applicants:** ApplicantDashboard, ApplicantPanel (the broken job-switcher route, labels, nested-interactive, chips wrap, announced loading).
- **C · modals:** PlacementFeeModal, HireConfirmModal, MarkFilledModal, PaymentForm (contrast of the tier badge, Dialog, "+ GST").
- **D · verification:** EmployerVerification, DocumentUpload, FarmPhotoUpload, FileDropzone, VerificationBadge, NzbnVerification.
- **E · post a job:** PostJob, JobStep1–8, LivePreviewSidebar.
- **F · shell, employer side:** Nav, Sidebar (employer items), SegmentedControl, Input, Select, StepIndicator, legacyRoutes (the rows the audit files there).
