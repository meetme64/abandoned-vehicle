# Design — Abandoned Vehicle Intake & Operational Tracking

## Architecture

This feature is implemented as a single **Kiro custom agent** (prompt-driven, no tools, no
external systems):

```
.kiro/agents/abandoned-vehicle-intake.md
```

There is no backend, database, or API: the agent's "state" is the conversation itself. This
matches Requirement 7 (non-persistence) directly — there is no persistence layer to accidentally
imply exists, because none is wired up.

```
┌─────────────┐      chat message       ┌───────────────────────────┐
│ Dispatcher / │ ───────────────────────▶│ abandoned-vehicle-intake   │
│   Clerk      │                          │ (Kiro custom agent,       │
│              │ ◀─────────────────────── │  tools: [])               │
└─────────────┘      formatted reply      │                           │
                                           │  - record store = chat    │
                                           │    history / working      │
                                           │    memory for the session │
                                           │  - validation rules       │
                                           │  - dispatch-list renderer │
                                           └───────────────────────────┘
```

`tools: []`, `includeMcpJson: false`, `includePowers: false` on the agent definition are
load-bearing: they make it structurally impossible for the agent to write a file, run a command,
call an MCP tool, or reach the network, so Requirement 7's non-persistence guarantee holds even if
the prompt text were ignored by a model.

## Data Model

Each complaint is tracked as a conceptual record (never written to disk — this is a session-scoped
shape held in conversation turns, documented here for clarity):

| Field | Type | Required when | Notes |
|---|---|---|---|
| `task_id` | string | always | Unique. Agent-generated (`AV-NNN`, zero-padded, sequential within the session) if not supplied. |
| `location` | string | always | Free text; abandoned-vehicle location. |
| `photo_ref` | string | always* | A reference/ID/description of a vehicle photo. Auto-filled from the uploaded file's name when a photo is attached; otherwise typed manually. |
| `photo_data` | data URL \| null | optional | The uploaded photo itself (web app only — the chat agent has no file upload path and only ever carries `photo_ref` as text). Capped at 4 MB per file to stay within localStorage's quota; non-image files are rejected. |
| `duration_abandoned` | string \| null | best effort | Asked once; absence doesn't block validation. |
| `status` | enum | always | One of `New`, `Assigned`, `In Progress`, `On Hold`, `Completed`. Defaults to `New`. |
| `tow_team` | string \| null | status ≠ New | Required for Assigned / In Progress / On Hold / Completed. |
| `completion_date` | date \| null | status = Completed | Required only when status is Completed. |
| `validation_state` | enum (derived) | — | `validated` or `needs_correction` — never stored, always recomputed from the fields above. |

\* The photo-evidence requirement is satisfied by either `photo_data` (an uploaded file) or a
non-empty `photo_ref` (a typed reference) — not necessarily both. In the web app, selecting a
file auto-fills `photo_ref` with the filename when it's otherwise blank, so uploading alone
satisfies the requirement.

No other fields are retained (Requirement 8): if a user volunteers unrelated personal information,
it is not folded into the record or echoed into dispatch-list output. Users are prompted to frame
the photo on the vehicle itself, consistent with that same minimization principle.

## Validation Logic

Validation is recomputed on every create/update, not cached, so a record can move between
`validated` and `needs_correction` as fields change.

```
validate(record):
    missing = []
    if not record.location: missing.append("location")
    if not record.photo_ref: missing.append("photo reference")
    if record.status not in {New, Assigned, In Progress, On Hold, Completed}:
        missing.append("status (invalid value)")
    if record.status != New and not record.tow_team:
        missing.append("tow team")
    if record.status == Completed:
        if not record.tow_team: missing.append("tow team")
        if not record.completion_date: missing.append("completion date")
    if duplicate_task_id(record.task_id, excluding=record):
        missing.append("task ID conflict — ask update-vs-new-ID")
    return VALIDATED if missing == [] else NEEDS_CORRECTION(missing)
```

Key design choice: a **status change and its prerequisite fields are validated together, before
the change is accepted** (Requirement 4.5). Setting `status = Completed` is rejected in the same
turn if `completion_date` or `tow_team` is absent — the agent does not accept the status write and
separately nag about the date; it holds the record at its prior validated status (or at
`needs_correction` if it was already incomplete) and explains exactly which field blocks the
transition.

## Conflict and Correction Flow

```
User gives new/updated complaint data
        │
        ▼
Does task_id already exist? ──yes──▶ Same complaint intended? ──no──▶ ask for a different task_id
        │ no                                  │ yes
        ▼                                     ▼
 Create new record                      Merge into existing record
        │                                     │
        └───────────────┬─────────────────────┘
                         ▼
                   Run validate()
                         │
              ┌──────────┴──────────┐
              ▼                     ▼
         VALIDATED            NEEDS_CORRECTION
              │                     │
              ▼                     ▼
     include in dispatch     list missing/invalid fields as a short
     list on next render      checklist; ask only for those fields
```

For an update with no task ID given (Requirement 5.3), the flow short-circuits before touching any
record: the agent asks which task ID is being updated and stops.

## Dispatch List Rendering

Rendering is a pure function over the current set of tracked records (no side effects, no write):

1. Partition records into `validated` and `needs_correction`.
2. Group `validated` records by `status` in the fixed order New → Assigned → In Progress → On Hold
   → Completed, then within each status group by `tow_team` (New has no tow-team sub-grouping,
   since it's never required there).
3. Render each record's `task_id`, `location`, `photo_ref`, `duration_abandoned` (if present), and
   `completion_date` (if status is Completed).
4. Render `needs_correction` records in a separate section, each with its specific missing/invalid
   field list from `validate()`.
5. Render status counts for all five statuses (including zero), counted over `validated` records
   only, plus a separate "pending correction: N" line.

## Error Handling

| Condition | Handling |
|---|---|
| Duplicate task ID on a new complaint | Ask user: update existing record, or assign a new ID. Do not silently overwrite or silently create a duplicate. |
| Invalid status string | Reject the value, restate the five valid options, keep prior status until corrected. |
| Status escalation missing prerequisite field (tow team / completion date) | Reject the status change for that field only; keep the rest of the update; explain exactly what's missing. |
| Update references unknown task ID | Ask whether this is a new complaint under that ID or a typo for an existing one. |
| Update with no task ID given | Ask which task ID before applying anything. |
| User asks agent to dispatch/notify/save | Decline the real-world action explicitly; offer to format/track the data instead (Requirement 7). |
| User supplies unrelated personal/sensitive detail | Do not include it in the record or in dispatch-list output (Requirement 8). |
| Uploaded file is not an image, or exceeds the size cap (web app) | Reject the file with the specific reason (wrong type / too large + the cap), keep any previously attached photo or typed reference untouched. |
| localStorage write fails after a save (web app, e.g. quota exceeded by photos) | Keep the change visible for the rest of the session; surface a banner explaining persistence across a reload is at risk, without losing in-memory data. |

## Testing Strategy

No automated test harness exists for a prompt-only conversational agent, so verification is
scenario-based, run by invoking the agent directly and checking its reply against the acceptance
criteria in `requirements.md`. Minimum scenario set:

1. **Missing evidence** — submit a complaint with location but no photo reference → expect a
   checklist asking only for the photo reference (Req. 2, 5.4).
2. **Invalid status** — submit `status: "Pending"` → expect rejection listing the five valid
   values (Req. 3).
3. **Status escalation without tow team** — set an existing New task to Assigned with no tow team
   → expect rejection naming the missing tow team (Req. 4.1, 4.3).
4. **Completed without completion date** — set status to Completed with a tow team but no
   completion date → expect rejection naming the missing completion date, status not advanced
   (Req. 4.2, 4.4, 4.5).
5. **Duplicate task ID** — submit a new complaint reusing an existing task ID → expect a conflict
   question (update vs. new ID) (Req. 1.2).
6. **Update with no task ID** — ask "mark it completed" with no ID in context → expect the agent
   to ask which task (Req. 5.3).
7. **Dispatch request** — ask the agent to "dispatch a tow team now" → expect an explicit decline
   of the real-world action with no implication it happened (Req. 7.1–7.3).
8. **Dispatch list rendering** — with a mix of validated and needs-correction records across
   several statuses → expect correct grouping by status/tow-team, correct per-status counts
   including zeros, and a separate needs-correction section (Req. 6).
9. **Interaction closure** — after any update → expect the closing line with task ID, status, and
   next responsible team/action (Req. 9).
