---
inclusion: always
---

# Project Structure

```
.kiro/
├── agents/
│   └── abandoned-vehicle-intake.md   # chat-agent interface (markdown front matter + prompt)
├── specs/
│   └── abandoned-vehicle-intake/
│       ├── requirements.md           # EARS-format acceptance criteria, 9 requirement areas
│       ├── design.md                 # architecture, data model, validation logic, error handling
│       └── tasks.md                  # implementation plan, checked off as work is verified
├── steering/                         # this file and its siblings — always-included project context
web/
├── index.html
├── package.json / tsconfig*.json / vite.config.ts
├── public/
└── src/
    ├── main.tsx                      # entry point
    ├── App.tsx                       # top-level state, wires form + table + lists together
    ├── App.css / index.css           # styling
    ├── types.ts                      # Status, ComplaintRecord, ComplaintDraft
    ├── validation.ts                 # validateRecord, isDuplicateTaskId — pure functions
    ├── dispatch.ts                   # classifyRecords, buildDispatchGroups, computeStatusCounts
    ├── storage.ts                    # localStorage load/save, generateTaskId
    ├── image.ts                      # photo file → data URL, size cap, byte formatting
    └── components/
        ├── Banner.tsx                # non-persistence/non-dispatch notice
        ├── ComplaintForm.tsx         # create/edit form — the one place records are written
        ├── RecordsTable.tsx          # all records, with Edit/Delete
        ├── DispatchList.tsx          # validated records grouped by status → tow team
        ├── StatusSummary.tsx         # counts across the five statuses
        └── NeedsCorrectionList.tsx   # records that don't yet validate
```

## Where state lives

`App.tsx` owns the single source of truth: the `records` array (loaded from `storage.ts` on
mount, written back on every change via `commitRecords`). Everything else — `editing`,
`validated`/`needsCorrection`, `dispatchGroups`, `statusCounts` — is derived from `records` with
`useMemo`, not stored separately. Don't introduce a second place that holds a copy of a record's
state; derive it.

## Where validation lives

`validateRecord` (`validation.ts`) is the single definition of what makes a record valid, used by
both the records table's badge and `dispatch.ts`'s classification. `ComplaintForm.tsx` duplicates
the same checks at submit time so it can block an invalid submission with field-level errors
*before* anything is ever written to `records` — if you add a new required-field rule, update
both: the submit-time check in `ComplaintForm.tsx` (so bad data is rejected, not just flagged) and
`validateRecord` in `validation.ts` (so it stays the canonical definition used everywhere else).

## Naming and style conventions

- Components: PascalCase filenames and exports, one component per file, in `src/components/`.
- Pure logic modules (`validation.ts`, `dispatch.ts`, `storage.ts`, `image.ts`) live directly
  under `src/`, not in `components/`, and export plain functions — no React imports in them.
- `Status` is the single union type (`"New" | "Assigned" | "In Progress" | "On Hold" |
  "Completed"`) and `STATUSES` is its canonical ordered array — group/iterate statuses by mapping
  over `STATUSES`, never by hand-listing the five strings elsewhere.
- A `ComplaintRecord` always carries `createdAt`/`updatedAt`; a `ComplaintDraft` (what the form
  produces) omits them — `App.tsx` is the only place that stamps timestamps.
- CSS is plain, hand-written (`App.css`), using the CSS variables already defined in
  `index.css` (`--accent`, `--border`, `--text`, etc.) rather than hard-coded colors, so dark
  mode (already wired via `prefers-color-scheme`) keeps working.

## Keeping the spec and the two interfaces in sync

When a rule changes (a new required field, a different status-transition rule, new output
formatting), update, in this order: `requirements.md` → `design.md` → the web app code → the
chat agent's prompt → `tasks.md`. Don't change one interface's behavior without checking whether
the spec and the other interface still describe the same rule.
