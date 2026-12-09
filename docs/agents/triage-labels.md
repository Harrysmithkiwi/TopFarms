# Triage labels

Recorded as `status:` in ticket frontmatter (see `issue-tracker.md`), not as tracker labels.

| Canonical role | Our string | Meaning |
|---|---|---|
| `needs-triage` | `needs-triage` | Needs evaluating |
| `needs-info` | `needs-info` | Waiting on the operator |
| `ready-for-agent` | `ready-for-agent` | Fully specified, an agent can build it |
| `ready-for-human` | `ready-for-human` | Needs the operator |
| `wontfix` | `wontfix` | Will not be actioned |

Plus `done` once the ticket's `done_when` command has been run and passed.
