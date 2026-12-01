export const STATUSES = [
  "New",
  "Assigned",
  "In Progress",
  "On Hold",
  "Completed",
] as const;

export type Status = (typeof STATUSES)[number];

export interface ComplaintRecord {
  taskId: string;
  location: string;
  /** A human-readable reference for the photo evidence (e.g. an uploaded file's name, or a typed reference/ID when no file is attached). */
  photoRef: string;
  /** The uploaded photo itself, as a data URL. Optional: a record can satisfy the photo-reference requirement with just `photoRef` text when no file is available. */
  photoDataUrl?: string;
  durationAbandoned?: string;
  status: Status;
  towTeam?: string;
  completionDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ValidationResult {
  valid: boolean;
  missing: string[];
}

export type ComplaintDraft = Omit<ComplaintRecord, "createdAt" | "updatedAt">;
