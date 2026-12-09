# Issue tracker: local markdown (design uplift)

Specs and tickets for the design uplift live as markdown files under
`.planning/design-uplift/waves/`. Not `.scratch/`: `.planning/` is where this repo keeps
planning work, and the waves belong beside `DECISIONS.md` and `HANDOVER.md`.

## Conventions

- One wave per directory: `.planning/design-uplift/waves/wave-N/`
- The spec is `wave-N/spec.md`
- Tickets are one file each at `wave-N/issues/NN-slug.md`, numbered from `01`
- Triage state lives in each ticket's YAML frontmatter as `status:` (see `triage-labels.md`),
  never as a GitHub label
- Blocking is a `blocked_by: [NN, NN]` frontmatter field; a ticket is unblocked when every
  ticket it lists is `status: done`
- Every ticket names the command that proves it is done (`done_when:`)
- Comments append under a `## Comments` heading at the bottom
- The wave handoff for the next session is `wave-N/handoff.md`

## When a skill says "publish to the issue tracker"

Create the file under `.planning/design-uplift/waves/wave-N/`.

## When a skill says "fetch the relevant ticket"

Read the file at the referenced path.

## Decisions

There is no `CONTEXT.md` and no `docs/adr/`. `.planning/design-uplift/DECISIONS.md` is the
decision log; read it before any ticket and never re-argue what it settles.
