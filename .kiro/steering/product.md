---
inclusion: always
---

# Product Overview

**Abandoned Vehicle Intake & Dispatch Tracker** — a tool for dispatchers/clerks to capture,
validate, and organize abandoned-vehicle complaints from initial report through tow-team
completion.

## Purpose

Support complaint intake and operational tracking for abandoned vehicles: collect a complaint,
check it has the evidence needed to act on it, track it through a fixed set of statuses, and
produce a dispatch-ready worklist and status summary a dispatcher can hand off to tow teams.

## Target users

Dispatchers and clerks handling abandoned-vehicle complaints — not the general public, and not an
automated integration with any outside system.

## Two interfaces, one rule set

Both interfaces implement the same rules, documented as the spec at
`.kiro/specs/abandoned-vehicle-intake/`:

- **Web app** (`web/`) — the primary interface. A form-driven single-page app: intake, edit,
  dispatch list, status summary, needs-correction view.
- **Custom chat agent** (`.kiro/agents/abandoned-vehicle-intake.md`) — a conversational
  alternative that validates and formats the same kind of record through chat instead of a form.

Keep both in sync when a rule changes (required fields, status transitions, validation
messages) — don't let one drift from the spec while the other is updated.

## Key features

- **Intake**: unique task ID (auto-generated as `AV-NNN` if not supplied), location, photo
  evidence (an uploaded photo or a typed reference), duration abandoned when known.
- **Status management**: exactly five statuses — New, Assigned, In Progress, On Hold, Completed.
  A tow team is required beyond New; a completion date is required for Completed. A status change
  missing its prerequisite field is rejected outright, not silently accepted and flagged later.
- **Dispatch-ready worklist**: validated records grouped by status, then by tow team.
- **Status summary**: counts across all five statuses (zeros included), plus a separate
  pending-correction count.
- **Needs-correction view**: records that don't yet validate, with the specific missing field(s)
  called out.

## Non-negotiable constraints (apply to every interface and every change)

- **Never claim a real-world action happened.** Neither interface dispatches a tow team, notifies
  personnel, or writes to any real database, dispatch system, or operational system. The web
  app's data lives only in the browser's local storage for that session; the chat agent's data
  lives only in the conversation. A tow-team assignment or a completion is operational data the
  user reports, never something the app performed or verified.
- **Data minimization.** Collect and display only what's needed for towing operations. Don't
  retain or surface unrelated personal details, and prompt users to photograph the vehicle only
  (not people or unrelated plates).
- **Validated vs. needs-correction must stay visibly distinct.** Never fold an incomplete or
  inconsistent record into counts or the dispatch list as if it were validated.
