import { STATUSES, type ComplaintRecord, type ValidationResult } from "./types";

/**
 * Re-derives validity on every call instead of caching it on the record,
 * so a record moves between "validated" and "needs correction" purely as a
 * function of its current field values (see design.md "Validation Logic").
 */
export function validateRecord(record: ComplaintRecord): ValidationResult {
  const missing: string[] = [];

  if (!record.location.trim()) missing.push("location");
  if (!record.photoRef.trim()) missing.push("photo reference");

  if (!STATUSES.includes(record.status)) {
    missing.push("status (invalid value)");
  }

  const requiresTowTeam = record.status !== "New";
  if (requiresTowTeam && !record.towTeam?.trim()) {
    missing.push("tow team");
  }

  if (record.status === "Completed" && !record.completionDate) {
    missing.push("completion date");
  }

  return { valid: missing.length === 0, missing };
}

/** True if `taskId` already belongs to a different record than `excludingIndex`. */
export function isDuplicateTaskId(
  records: ComplaintRecord[],
  taskId: string,
  excludeTaskId?: string,
): boolean {
  const normalized = taskId.trim().toLowerCase();
  return records.some(
    (r) => r.taskId.toLowerCase() === normalized && r.taskId !== excludeTaskId,
  );
}
