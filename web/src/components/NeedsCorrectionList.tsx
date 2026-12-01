import type { ComplaintRecord } from "../types";

interface Props {
  items: { record: ComplaintRecord; missing: string[] }[];
  onEdit: (taskId: string) => void;
}

export function NeedsCorrectionList({ items, onEdit }: Props) {
  return (
    <div className="panel">
      <h2>Needs correction ({items.length})</h2>
      {items.length === 0 ? (
        <p className="empty">Nothing is pending correction.</p>
      ) : (
        <ul className="needs-correction-list">
          {items.map(({ record, missing }) => (
            <li key={record.taskId}>
              <strong>{record.taskId}</strong> ({record.status}, {record.location || "no location"}
              ) — missing: {missing.join(", ")}.{" "}
              <button type="button" className="link-button" onClick={() => onEdit(record.taskId)}>
                Fix now
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
