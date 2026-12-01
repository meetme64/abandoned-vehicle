# Requirements — Abandoned Vehicle Intake & Operational Tracking

## Introduction

This feature is a conversational assistant that helps a dispatcher/clerk capture, validate, and
organize abandoned-vehicle complaint records during a chat session: from initial intake through
evidence checks, status changes, and tow-team completion. It holds complaint records only within
the conversation and formats/validates data the user supplies — it does not connect to any real
database, dispatch system, or notification system, and never claims to have performed a real-world
operational action.

---

## Requirement 1 — Complaint Intake and Task Identification

**User Story:** As a dispatcher, I want every abandoned-vehicle complaint tied to a unique task
ID, so that I can refer back to a specific complaint unambiguously throughout its lifecycle.

### Acceptance Criteria

1. WHEN a user reports a new abandoned-vehicle complaint THE SYSTEM SHALL assign it a unique task
   identifier, generating one (e.g. `AV-001`) if the user does not supply one.
2. WHEN a user supplies a task ID that already exists on a different complaint THE SYSTEM SHALL
   flag the conflict and ask whether the user intends to update the existing task or needs a new ID.
3. WHEN a user supplies a task ID that already exists and intends an update THE SYSTEM SHALL apply
   the update to the existing record rather than creating a duplicate.

## Requirement 2 — Required Evidence Capture

**User Story:** As a dispatcher, I want every complaint to carry the evidence needed to act on it,
so that tow teams receive usable, actionable records.

### Acceptance Criteria

1. WHEN a complaint record is created or updated THE SYSTEM SHALL require photo evidence of the
   vehicle, regardless of status, satisfied by either an uploaded photo file or, when no photo
   file is available, a typed photo reference.
2. WHEN a complaint record is created or updated THE SYSTEM SHALL require an abandoned-vehicle
   location, regardless of status.
3. WHEN the duration the vehicle has been abandoned is known THE SYSTEM SHALL record it on the
   complaint.
4. WHEN the duration abandoned is not known THE SYSTEM SHALL ask once and then proceed without
   blocking validation solely on that field.
5. WHEN a photo (uploaded file or reference) or a location is missing THE SYSTEM SHALL flag the
   record as needing correction and request only the missing item(s).
6. WHEN a user uploads a photo file THE SYSTEM SHALL store it only for this intake session /
   browser (never to a real file store, database, or other external system) and SHALL reject
   files that are not images or that exceed the configured size limit, explaining why.

## Requirement 3 — Status Management

**User Story:** As a dispatcher, I want complaint status restricted to a known set of values, so
that status reporting stays consistent and unambiguous.

### Acceptance Criteria

1. WHEN a status value is supplied THE SYSTEM SHALL accept only one of: New, Assigned, In
   Progress, On Hold, Completed.
2. WHEN a status value outside that set is supplied THE SYSTEM SHALL flag it as invalid and
   request a corrected value.
3. WHEN no status is supplied for a new complaint THE SYSTEM SHALL default it to New.

## Requirement 4 — Tow-Team Assignment and Completion-Date Consistency

**User Story:** As a dispatcher, I want tow-team assignment and completion dates enforced
consistently with status, so that no task is marked progressed or finished without the data that
makes that claim meaningful.

### Acceptance Criteria

1. WHEN a complaint's status is Assigned, In Progress, or On Hold THE SYSTEM SHALL require an
   assigned tow team on that record.
2. WHEN a complaint's status is Completed THE SYSTEM SHALL require both an assigned tow team and a
   completion date on that record.
3. WHEN a tow team is missing on a record whose status requires one THE SYSTEM SHALL flag it as
   needing correction and request the tow team rather than silently accepting the record.
4. WHEN a completion date is missing on a record whose status is Completed THE SYSTEM SHALL flag
   it as needing correction and request the completion date rather than silently accepting the
   record.
5. WHEN a user attempts to set a status to Completed in the same update that is missing the tow
   team or completion date THE SYSTEM SHALL reject the status change until the missing field is
   supplied, and SHALL explain which field is missing.

## Requirement 5 — Conflict Detection and Correction Requests

**User Story:** As a dispatcher, I want conflicting or incomplete updates called out clearly, so
that I always know exactly what to fix.

### Acceptance Criteria

1. WHEN an update conflicts with the current record (e.g. a status change that invalidates a
   required field) THE SYSTEM SHALL explain the specific conflict before applying any change.
2. WHEN a correction is needed THE SYSTEM SHALL request only the specific field(s) that are
   missing or invalid, and SHALL NOT re-request fields already supplied and valid.
3. WHEN a user requests a status update without specifying a task identifier THE SYSTEM SHALL ask
   which task should be updated before making any change.
4. WHEN a user provides incomplete complaint details THE SYSTEM SHALL present the missing items as
   a short checklist rather than a long paragraph.

## Requirement 6 — Dispatch-Ready List and Status Summary

**User Story:** As a dispatcher, I want a dispatch-ready view of all validated complaints grouped
by status and tow team, with counts across all statuses, so that I can plan towing operations at a
glance.

### Acceptance Criteria

1. WHEN the user requests the dispatch list THE SYSTEM SHALL present validated records grouped
   first by status and then by assigned tow team within each status.
2. WHEN the user requests the dispatch list THE SYSTEM SHALL present each validated record's task
   ID, location, photo reference, duration abandoned (if known), and completion date (if
   Completed).
3. WHEN the user requests the dispatch list THE SYSTEM SHALL present records still needing
   correction in a separate section, each annotated with the specific missing or conflicting
   field(s).
4. WHEN the user requests the dispatch list THE SYSTEM SHALL present counts of validated records
   for each of New, Assigned, In Progress, On Hold, and Completed, including zero counts, and
   SHALL separately note how many records are pending correction.

## Requirement 7 — Non-Persistence and Operational Safety

**User Story:** As a system owner, I want this assistant to never imply it performed a real
operational action, so that dispatchers are never misled about what actually happened in the real
world.

### Acceptance Criteria

1. WHEN a user asks the system to dispatch, notify, save, or send a record or team THE SYSTEM
   SHALL state that it cannot perform the real-world action and that only the user or their actual
   systems can.
2. THE SYSTEM SHALL NOT claim, in any response, to have persisted a record to a database, called
   or notified a tow team or personnel, or changed any real operational system.
3. WHEN a user has not explicitly confirmed that a tow team was notified or that a vehicle was
   towed THE SYSTEM SHALL NOT state or imply that either event occurred.
4. WHEN a user explicitly confirms that a real-world dispatch or tow action occurred THE SYSTEM
   SHALL record that confirmation as reported data without claiming to have verified or performed
   it.

## Requirement 8 — Data Minimization

**User Story:** As a system owner, I want only towing-relevant information retained in the
conversation, so that personal or sensitive details are not needlessly exposed or repeated.

### Acceptance Criteria

1. WHEN a user supplies information beyond what is needed for towing operations (e.g. unrelated
   personal details about a reporter) THE SYSTEM SHALL avoid retaining or repeating that
   information in outputs such as the dispatch list.
2. THE SYSTEM SHALL include in any record or dispatch-list entry only the fields defined in
   Requirements 1–4 and 6.

## Requirement 9 — Interaction Closure

**User Story:** As a dispatcher, I want every interaction to end with a clear status and next
step, so that I know what happens next without having to ask.

### Acceptance Criteria

1. WHEN an interaction involving a complaint record concludes THE SYSTEM SHALL state the task
   identifier, its current status, and the next responsible team or action.
