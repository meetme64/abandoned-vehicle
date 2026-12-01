import type { ComplaintRecord } from "../types";
import { validateRecord } from "../validation";

interface Props {
  records: ComplaintRecord[];
  onEdit: (taskId: string) => void;
  onDelete: (taskId: string) => void;
}

export function RecordsTable({ records, onEdit, onDelete }: Props) {
  if (records.length === 0) {
    return (
      <div className="panel">
        <h2>All complaints</h2>
        <p className="empty">No complaints logged yet. Use the form above to add one.</p>
      </div>
    );
  }

  const sorted = [...records].sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  return (
    <div className="panel">
      <h2>All complaints ({records.length})</h2>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Task ID</th>
              <th>Status</th>
              <th>Location</th>
              <th>Photo</th>
              <th>Duration</th>
              <th>Tow team</th>
              <th>Completion date</th>
              <th>Validity</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => {
              const result = validateRecord(r);
              return (
                <tr key={r.taskId}>
                  <td>{r.taskId}</td>
                  <td>
                    <span className={`status-pill status-${r.status.replace(/\s+/g, "-").toLowerCase()}`}>
                      {r.status}
                    </span>
                  </td>
                  <td>{r.location}</td>
                  <td>
                    {r.photoDataUrl ? (
                      <img
                        src={r.photoDataUrl}
                        alt={`Vehicle for ${r.taskId}`}
                        className="thumb"
                        title={r.photoRef}
                        onClick={() => window.open(r.photoDataUrl, "_blank")}
                      />
                    ) : (
                      r.photoRef
                    )}
                  </td>
                  <td>{r.durationAbandoned || <span className="muted">unknown</span>}</td>
                  <td>{r.towTeam || <span className="muted">—</span>}</td>
                  <td>{r.completionDate || <span className="muted">—</span>}</td>
                  <td>
                    {result.valid ? (
                      <span className="badge badge-valid">Validated</span>
                    ) : (
                      <span className="badge badge-invalid" title={result.missing.join(", ")}>
                        Needs correction
                      </span>
                    )}
                  </td>
                  <td className="row-actions">
                    <button type="button" className="link-button" onClick={() => onEdit(r.taskId)}>
                      Edit
                    </button>
                    <button
                      type="button"
                      className="link-button danger"
                      onClick={() => onDelete(r.taskId)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
