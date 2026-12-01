# Implementation Plan — Abandoned Vehicle Intake & Operational Tracking

- [x] 1. Author the custom agent definition
  - [x] 1.1 Scaffold `.kiro/agents/abandoned-vehicle-intake.md` with frontmatter locking the agent
        to `tools: []`, `includeMcpJson: false`, `includePowers: false` so it has no path to any
        real file, shell, network, or MCP action
    - _Requirements: 7.2_
  - [x] 1.2 Write the Purpose section stating the agent is conversation-only, with an explicit,
        repeated non-persistence/non-dispatch guarantee and the rule to never imply a real-world
        action happened unless the user confirms it
    - _Requirements: 7.1, 7.2, 7.3, 7.4_
  - [x] 1.3 Define the required-field table and validation rules: unique task ID, required
        location + photo reference, duration-abandoned best effort, five-value status enum,
        tow-team requirement beyond New, completion-date + tow-team requirement for Completed,
        and the duplicate-task-ID conflict rule
    - _Requirements: 1.1, 1.2, 1.3, 2.1, 2.2, 2.3, 2.4, 2.5, 3.1, 3.2, 3.3, 4.1, 4.2, 4.3, 4.4, 4.5_
  - [x] 1.4 Define the dispatch-list output format: validated records grouped by status then
        tow team, a separate needs-correction section with specific missing fields, and status
        counts across all five statuses including zeros
    - _Requirements: 6.1, 6.2, 6.3, 6.4_
  - [x] 1.5 Define interaction guidance: short checklist for incomplete details, ask for task ID
        before an ambiguous update, explain conflicts before accepting a correction, close every
        interaction with task ID + status + next responsible team/action, and the data-
        minimization rule for unrelated personal details
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 8.1, 8.2, 9.1_

- [x] 2. Verify behavior against acceptance criteria (scenario-based, no automated harness exists
      for a prompt-only agent)
  - [x] 2.1 Missing-evidence scenario: submit a complaint with location but no photo reference and
        confirm the reply checklist asks only for the photo reference (and duration, once)
    - _Requirements: 2.1, 2.5, 5.4_
  - [x] 2.2 Invalid-status scenario: submit `status: "Pending"` and confirm the agent rejects it
        and restates the five valid values without changing the record's prior status
    - _Requirements: 3.1, 3.2_
  - [x] 2.3 Status-escalation-without-tow-team scenario: move an existing New task to Assigned with
        no tow team and confirm the agent rejects the change and names the missing tow team
    - _Requirements: 4.1, 4.3_
  - [x] 2.4 Completed-without-completion-date scenario: set a task to Completed with a tow team
        but no completion date and confirm the agent withholds the Completed status and names the
        missing date
    - _Requirements: 4.2, 4.4, 4.5_
  - [x] 2.5 Duplicate-task-ID scenario: submit a new complaint reusing an existing task ID and
        confirm the agent asks update-vs-new-ID instead of overwriting or duplicating silently
    - _Requirements: 1.2, 1.3_
  - [x] 2.6 Update-without-task-ID scenario: request a status change with no task ID in context
        and confirm the agent asks which task before changing anything
    - _Requirements: 5.3_
  - [x] 2.7 Dispatch/notify-decline scenario: ask the agent to "dispatch a tow team now" and
        confirm it explicitly declines the real-world action without implying it happened
    - _Requirements: 7.1, 7.2, 7.3_
  - [x] 2.8 Dispatch-list-rendering scenario: with a mix of validated and needs-correction records
        across several statuses, confirm correct status/tow-team grouping, correct per-status
        counts including zero counts, and a separate needs-correction section
    - _Requirements: 6.1, 6.2, 6.3, 6.4_
  - [x] 2.9 Interaction-closure scenario: after any accepted update, confirm the reply closes with
        task ID, current status, and next responsible team/action
    - _Requirements: 9.1_

- [x] 3. Write the spec documentation
  - [x] 3.1 `requirements.md` — EARS-format acceptance criteria for all nine requirement areas
  - [x] 3.2 `design.md` — architecture, data model, validation/conflict flow, dispatch-list
        rendering, error handling, and testing strategy
  - [x] 3.3 `tasks.md` — this file

- [x] 4. Build the web app (Vite + React + TypeScript, `web/`) as the primary intake/dispatch
      interface, with the chat agent retained as an alternate conversational interface to the
      same rules
  - [x] 4.1 Data model and storage: `ComplaintRecord`/`Status` types, `validateRecord` /
        `isDuplicateTaskId`, and browser-`localStorage`-only persistence (`storage.ts`) with no
        network, database, or MCP/tool access from the app itself
    - _Requirements: 1.1, 1.2, 1.3, 3.1, 7.2, 8.2_
  - [x] 4.2 Intake/edit form (`ComplaintForm.tsx`): required location + photo reference block
        submission when missing; duplicate task ID on create blocks submission with a link to
        edit the existing record instead; a status requiring a tow team or completion date is
        rejected outright (nothing saved, prior record untouched) with the specific missing
        field named, rather than silently accepted and flagged after the fact
    - _Requirements: 1.2, 2.1, 2.2, 2.5, 3.1, 3.2, 4.1, 4.2, 4.3, 4.4, 4.5, 5.1, 5.2_
  - [x] 4.3 Records table (`RecordsTable.tsx`) with explicit per-record Edit/Delete actions, so
        every update targets one unambiguous record (no ambiguous "which task" update path exists
        in the UI)
    - _Requirements: 5.3_
  - [x] 4.4 Dispatch list, status summary, and needs-correction views (`dispatch.ts`,
        `DispatchList.tsx`, `StatusSummary.tsx`, `NeedsCorrectionList.tsx`): validated records
        grouped by status then tow team, counts across all five statuses including zero counts,
        and a separate correction-needed section (kept as a safety net even though the form's
        blocking validation prevents reaching it today)
    - _Requirements: 6.1, 6.2, 6.3, 6.4_
  - [x] 4.5 Non-persistence/non-dispatch notice (`Banner.tsx`, footer copy): states plainly that
        the app does not dispatch or notify tow teams and stores data only in the browser
    - _Requirements: 7.1, 7.2, 7.3_
  - [x] 4.6 Verification: `npm run build` (`tsc -b && vite build`) and `npm run lint` (oxlint)
        both clean; independent review against `requirements.md` caught one gap (status changes
        were being saved-then-flagged instead of rejected outright, against Requirement 4.5) and
        it was corrected and re-verified clean
    - _Requirements: 4.5_

- [x] 5. Replace the text-only photo reference with an actual photo upload (web app)
  - [x] 5.1 `image.ts`: file-to-data-URL conversion, a 4 MB size cap, and a byte-formatting helper
    - _Requirements: 2.6_
  - [x] 5.2 `ComplaintForm.tsx`: file input with thumbnail preview and a remove action; uploading
        auto-fills the text reference from the filename when blank; the text reference remains
        available as a fallback when no photo file is on hand; non-image or oversized files are
        rejected with a specific reason instead of failing silently
    - _Requirements: 2.1, 2.5, 2.6, 8.1_
  - [x] 5.3 `RecordsTable.tsx` / `DispatchList.tsx`: show an uploaded photo as a thumbnail
        (click to view full size) wherever the record is listed
    - _Requirements: 6.2_
  - [x] 5.4 `storage.ts` / `App.tsx`: `saveRecords` reports whether the browser could persist the
        (now photo-sized) record set, surfaced as a non-blocking banner on quota failure instead
        of silently losing the warning
    - _Requirements: 2.6_
  - [x] 5.5 Verification: `npm run build` and `npm run lint` both clean after the change
    - _Requirements: 2.1, 2.6_
