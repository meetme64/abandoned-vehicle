import { STATUSES } from "../types";
import type { StatusCounts } from "../dispatch";

interface Props {
  counts: StatusCounts;
  pendingCorrection: number;
}

export function StatusSummary({ counts, pendingCorrection }: Props) {
  return (
    <div className="panel">
      <h2>Status summary</h2>
      <div className="summary-grid">
        {STATUSES.map((status) => (
          <div key={status} className="summary-card">
            <div className="summary-count">{counts[status]}</div>
            <div className="summary-label">{status}</div>
          </div>
        ))}
      </div>
      <p className="hint">
        Counts reflect validated records only.{" "}
        {pendingCorrection > 0
          ? `${pendingCorrection} record${pendingCorrection === 1 ? "" : "s"} pending correction, not counted above.`
          : "No records are pending correction."}
      </p>
    </div>
  );
}
