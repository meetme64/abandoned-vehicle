---
inclusion: always
---

# Technology Stack

## Web app (`web/`)

- **Vite** (`^8`) + **React** (`^19`) + **TypeScript** (`~7`), scaffolded with the
  `react-ts` template.
- **oxlint** (`^1`) is the linter — run `npm run lint`. There is no separate formatter configured;
  match the existing code's style.
- **No backend, no database, no network calls.** This is a client-only app. The only persistence
  is the browser's `localStorage` (see `src/storage.ts`), scoped to one browser/profile. Do not
  add a server, an API client, or any external integration without the user explicitly asking
  for it — it would contradict the non-persistence/non-dispatch guarantee in `product.md`.
- **No test framework is set up yet.** Verification today is `npm run build` (type-checks via
  `tsc -b` then bundles) and `npm run lint`, plus scenario-based manual/sub-agent review against
  `.kiro/specs/abandoned-vehicle-intake/requirements.md`. If you add real tests, prefer something
  that plugs into Vite (e.g. Vitest) over introducing a separate runner.
- Dev server: `npm run dev` (default port 5173, falls back to the next free port if occupied).
  Build: `npm run build`. Preview a production build: `npm run preview`.

## Chat agent (`.kiro/agents/abandoned-vehicle-intake.md`)

- A Kiro custom agent defined entirely in markdown front matter + prompt — no code. It is
  deliberately configured with `tools: []`, `includeMcpJson: false`, `includePowers: false`, so it
  has no file, shell, network, or MCP access. Keep it that way: the inability to touch a real
  system is what makes its non-persistence claims true rather than just stated.

## Spec-driven development

- Feature work is tracked under `.kiro/specs/abandoned-vehicle-intake/`: `requirements.md`
  (EARS-format acceptance criteria), `design.md` (architecture/data model/validation logic),
  `tasks.md` (implementation plan, checked off as work completes and is verified). When behavior
  changes, update the relevant spec file(s) alongside the code — don't let the spec drift from
  what's actually implemented.

## Conventions to follow when adding code

- TypeScript strict typing via the existing `tsconfig.*.json` — don't loosen it.
- Pure, side-effect-free functions for business logic (`validation.ts`, `dispatch.ts`, `image.ts`),
  kept separate from React components so they're easy to reason about and (eventually) test.
- Form-level validation blocks an invalid submission outright (inline field errors, nothing
  saved) rather than saving an inconsistent record and flagging it after the fact — this is a
  deliberate choice to satisfy the spec's "reject the status change" requirement; don't reintroduce
  the save-then-flag pattern for status/tow-team/completion-date consistency.
- Components are remounted (via a `key` prop keyed on the record's task ID) rather than
  synchronized via `useEffect`, to avoid cascading-render lint warnings and keep form state simple.
