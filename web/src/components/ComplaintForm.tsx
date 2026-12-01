import { useState } from "react";
import { STATUSES, type ComplaintDraft, type ComplaintRecord, type Status } from "../types";
import { isDuplicateTaskId } from "../validation";
import { generateTaskId } from "../storage";
import { MAX_PHOTO_BYTES, formatBytes, readFileAsDataUrl } from "../image";

interface Props {
  records: ComplaintRecord[];
  editing: ComplaintRecord | null;
  onSave: (draft: ComplaintDraft) => void;
  onCancel: () => void;
  onJumpToEdit: (taskId: string) => void;
}

const emptyFields = {
  taskId: "",
  location: "",
  photoRef: "",
  photoDataUrl: "" as string | undefined,
  durationAbandoned: "",
  status: "New" as Status,
  towTeam: "",
  completionDate: "",
};

/**
 * The parent remounts this component with a fresh `key` whenever `editing`
 * changes (switching records, or between create/edit mode), so form state
 * can simply be initialized once from props instead of synchronized via an
 * effect.
 */
function initialFieldsFor(editing: ComplaintRecord | null) {
  if (!editing) return emptyFields;
  return {
    taskId: editing.taskId,
    location: editing.location,
    photoRef: editing.photoRef,
    photoDataUrl: editing.photoDataUrl,
    durationAbandoned: editing.durationAbandoned ?? "",
    status: editing.status,
    towTeam: editing.towTeam ?? "",
    completionDate: editing.completionDate ?? "",
  };
}

export function ComplaintForm({ records, editing, onSave, onCancel, onJumpToEdit }: Props) {
  const [fields, setFields] = useState(() => initialFieldsFor(editing));
  const [taskIdConflict, setTaskIdConflict] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [photoError, setPhotoError] = useState<string | null>(null);

  function update<K extends keyof typeof fields>(key: K, value: (typeof fields)[K]) {
    setFields((f) => ({ ...f, [key]: value }));
    if (key === "taskId") setTaskIdConflict(null);
  }

  async function handlePhotoFile(file: File | null) {
    setPhotoError(null);
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setPhotoError("Please choose an image file.");
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setPhotoError(
        `That photo is ${formatBytes(file.size)} — please choose one under ${formatBytes(MAX_PHOTO_BYTES)}.`,
      );
      return;
    }

    try {
      const dataUrl = await readFileAsDataUrl(file);
      setFields((f) => ({
        ...f,
        photoDataUrl: dataUrl,
        // Only auto-fill the reference text if the user hasn't already typed one.
        photoRef: f.photoRef.trim() || file.name,
      }));
    } catch {
      setPhotoError("Could not read that photo. Please try another file.");
    }
  }

  function removePhoto() {
    setFields((f) => ({ ...f, photoDataUrl: undefined }));
    setPhotoError(null);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    // A status change is rejected outright — nothing is saved, the prior
    // record (if any) is left untouched — until its prerequisite fields are
    // present. This is checked alongside the always-required fields so the
    // user sees every blocking issue at once.
    const errors: Record<string, string> = {};
    if (!fields.location.trim()) errors.location = "Location is required.";
    if (!fields.photoRef.trim() && !fields.photoDataUrl) {
      errors.photoRef = "Upload a photo, or enter a photo reference if none is available.";
    }
    if (fields.status !== "New" && !fields.towTeam.trim()) {
      errors.towTeam = `Tow team is required to set status to "${fields.status}".`;
    }
    if (fields.status === "Completed" && !fields.completionDate) {
      errors.completionDate = 'Completion date is required to set status to "Completed".';
    }

    const trimmedTaskId = fields.taskId.trim();
    if (!editing && trimmedTaskId && isDuplicateTaskId(records, trimmedTaskId)) {
      setTaskIdConflict(trimmedTaskId);
      return;
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});

    const taskId = editing ? editing.taskId : trimmedTaskId || generateTaskId(records);

    onSave({
      taskId,
      location: fields.location.trim(),
      photoRef: fields.photoRef.trim() || (fields.photoDataUrl ? "uploaded photo" : ""),
      photoDataUrl: fields.photoDataUrl || undefined,
      durationAbandoned: fields.durationAbandoned.trim() || undefined,
      status: fields.status,
      towTeam: fields.towTeam.trim() || undefined,
      completionDate: fields.completionDate || undefined,
    });

    if (!editing) setFields(emptyFields);
  }

  const towTeamRequired = fields.status !== "New";
  const completionDateRequired = fields.status === "Completed";

  return (
    <form className="panel complaint-form" onSubmit={handleSubmit}>
      <h2>{editing ? `Update ${editing.taskId}` : "New complaint"}</h2>

      <div className="field-grid">
        <label>
          Task ID
          <input
            type="text"
            placeholder="auto-generated if blank"
            value={fields.taskId}
            disabled={!!editing}
            onChange={(e) => update("taskId", e.target.value)}
          />
        </label>

        <label>
          Status
          <select
            value={fields.status}
            onChange={(e) => update("status", e.target.value as Status)}
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>

        <label>
          Location <span className="required">*</span>
          <input
            type="text"
            placeholder="e.g. 5th & Main"
            value={fields.location}
            onChange={(e) => update("location", e.target.value)}
          />
          {fieldErrors.location && <span className="field-error">{fieldErrors.location}</span>}
        </label>

        <label className="photo-field">
          Vehicle photo <span className="required">*</span>
          <div className="photo-upload">
            {fields.photoDataUrl ? (
              <div className="photo-preview">
                <img src={fields.photoDataUrl} alt="Uploaded vehicle" />
                <button type="button" className="link-button danger" onClick={removePhoto}>
                  Remove photo
                </button>
              </div>
            ) : (
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handlePhotoFile(e.target.files?.[0] ?? null)}
              />
            )}
            {photoError && <span className="field-error">{photoError}</span>}
          </div>
          <input
            type="text"
            className="photo-ref-text"
            placeholder="or type a reference, e.g. PH-014, if no photo file is available"
            value={fields.photoRef}
            onChange={(e) => update("photoRef", e.target.value)}
          />
          {fieldErrors.photoRef && <span className="field-error">{fieldErrors.photoRef}</span>}
          <span className="hint">Capture the vehicle only — avoid including people or plates from other vehicles.</span>
        </label>

        <label>
          Duration abandoned
          <input
            type="text"
            placeholder="if known, e.g. 3 days"
            value={fields.durationAbandoned}
            onChange={(e) => update("durationAbandoned", e.target.value)}
          />
        </label>

        <label>
          Tow team {towTeamRequired && <span className="required">*</span>}
          <input
            type="text"
            placeholder={towTeamRequired ? "required for this status" : "not required for New"}
            value={fields.towTeam}
            onChange={(e) => update("towTeam", e.target.value)}
          />
          {fieldErrors.towTeam && <span className="field-error">{fieldErrors.towTeam}</span>}
        </label>

        <label>
          Completion date {completionDateRequired && <span className="required">*</span>}
          <input
            type="date"
            value={fields.completionDate}
            onChange={(e) => update("completionDate", e.target.value)}
          />
          {fieldErrors.completionDate && (
            <span className="field-error">{fieldErrors.completionDate}</span>
          )}
        </label>
      </div>

      {taskIdConflict && (
        <div className="conflict-notice">
          Task ID <strong>{taskIdConflict}</strong> is already in use by another record. Choose a
          different ID for a new complaint, or{" "}
          <button type="button" className="link-button" onClick={() => onJumpToEdit(taskIdConflict)}>
            edit the existing {taskIdConflict} record
          </button>{" "}
          instead.
        </div>
      )}

      <p className="hint">
        Tow team and completion date can be left blank only while status is "New". Choosing
        Assigned, In Progress, or On Hold requires a tow team first; choosing Completed requires
        both a tow team and a completion date — the status change is rejected with the specific
        missing field called out until those are supplied.
      </p>

      <div className="form-actions">
        <button type="submit">{editing ? "Save changes" : "Add complaint"}</button>
        {editing && (
          <button type="button" className="secondary" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
