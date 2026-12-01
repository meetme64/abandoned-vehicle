import type { ComplaintRecord } from "./types";

const STORAGE_KEY = "abandoned-vehicle-intake:records";

/**
 * Persistence here is a browser-local convenience only (so a page refresh
 * doesn't lose intake work in progress). It is not a database, dispatch
 * system, or notification system, and nothing written here is synced to any
 * external or operational system.
 */
export function loadRecords(): ComplaintRecord[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Returns false if the save couldn't be persisted (e.g. localStorage quota
 * exceeded — uploaded photos make this newly plausible — or private-mode
 * storage restrictions). The in-memory record list in the running app stays
 * usable either way; only persistence across a reload is at risk.
 */
export function saveRecords(records: ComplaintRecord[]): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    return true;
  } catch {
    return false;
  }
}

/** Next sequential AV-### id not already in use. */
export function generateTaskId(records: ComplaintRecord[]): string {
  let max = 0;
  for (const r of records) {
    const match = /^AV-(\d+)$/i.exec(r.taskId.trim());
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > max) max = n;
    }
  }
  return `AV-${String(max + 1).padStart(3, "0")}`;
}
