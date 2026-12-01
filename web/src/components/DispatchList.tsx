import type { StatusGroup } from "../dispatch";

interface Props {
  groups: StatusGroup[];
}

export function DispatchList({ groups }: Props) {
  const hasAny = groups.some((g) => g.towTeamGroups.length > 0);

  return (
    <div className="panel">
      <h2>Dispatch-ready list</h2>
      {!hasAny && <p className="empty">No validated records yet.</p>}

      {groups.map((group) =>
        group.towTeamGroups.length === 0 ? null : (
          <div key={group.status} className="dispatch-status-group">
            <h3>{group.status}</h3>
            {group.towTeamGroups.map((teamGroup) => (
              <div key={teamGroup.towTeam || "none"} className="dispatch-team-group">
                {teamGroup.towTeam && <h4>{teamGroup.towTeam}</h4>}
                <ul className="dispatch-record-list">
                  {teamGroup.records.map((r) => (
                    <li key={r.taskId}>
                      {r.photoDataUrl && (
                        <img
                          src={r.photoDataUrl}
                          alt={`Vehicle for ${r.taskId}`}
                          className="thumb-dispatch"
                          onClick={() => window.open(r.photoDataUrl, "_blank")}
                        />
                      )}
                      <strong>{r.taskId}</strong> — {r.location} · photo: {r.photoRef}
                      {r.durationAbandoned && <> · abandoned: {r.durationAbandoned}</>}
                      {r.status === "Completed" && r.completionDate && (
                        <> · completed: {r.completionDate}</>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ),
      )}
    </div>
  );
}
