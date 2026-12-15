# Issue tracker: local markdown (launch pilot)

Tickets live as markdown files under `.planning/launch-pilot/issues/`. The map that indexes them
is `.planning/launch-pilot/map.md`. Earlier waves are history under `.planning/_archive/`.

## Conventions

- Tickets are one file each, named `NN-slug.md` and numbered from `01`
- Triage state lives in each ticket's YAML frontmatter as `status:` (see `triage-labels.md`),
  never as a GitHub label
- Blocking is a `blocked_by: [NN, NN]` frontmatter field; a ticket is unblocked when every
  ticket it lists is `status: done`
- Every ticket names the command that proves it is done (`done_when:`)
- Comments append under a `## Comments` heading at the bottom

## When a skill says "publish to the issue tracker"

Create the file under `.planning/launch-pilot/issues/` and add it to the map.

## When a skill says "fetch the relevant ticket"

Read the file at the referenced path.

## Decisions

There is no `CONTEXT.md` and no `docs/adr/`. `.planning/design-uplift/DECISIONS.md` is the
decision log; read it before any ticket and never re-argue what it settles.
