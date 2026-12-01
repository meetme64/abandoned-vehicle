import { STATUSES, type ComplaintRecord, type Status } from "./types";
import { validateRecord } from "./validation";

export interface TowTeamGroup {
  towTeam: string;
  records: ComplaintRecord[];
}

export interface StatusGroup {
  status: Status;
  towTeamGroups: TowTeamGroup[];
}

export type StatusCounts = Record<Status, number>;

export interface Classified {
  validated: ComplaintRecord[];
  needsCorrection: { record: ComplaintRecord; missing: string[] }[];
}

export function classifyRecords(records: ComplaintRecord[]): Classified {
  const validated: ComplaintRecord[] = [];
  const needsCorrection: { record: ComplaintRecord; missing: string[] }[] = [];

  for (const record of records) {
    const result = validateRecord(record);
    if (result.valid) {
      validated.push(record);
    } else {
      needsCorrection.push({ record, missing: result.missing });
    }
  }

  return { validated, needsCorrection };
}

/** Validated records grouped by status (fixed order), then by tow team. */
export function buildDispatchGroups(validated: ComplaintRecord[]): StatusGroup[] {
  return STATUSES.map((status) => {
    const inStatus = validated.filter((r) => r.status === status);

    if (status === "New") {
      // Tow team is never required (or expected) for New, so it isn't used
      // as a grouping key here.
      return {
        status,
        towTeamGroups: inStatus.length
          ? [{ towTeam: "", records: inStatus }]
          : [],
      };
    }

    const byTeam = new Map<string, ComplaintRecord[]>();
    for (const r of inStatus) {
      const team = r.towTeam?.trim() || "Unassigned";
      const bucket = byTeam.get(team) ?? [];
      bucket.push(r);
      byTeam.set(team, bucket);
    }

    const towTeamGroups = Array.from(byTeam.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([towTeam, teamRecords]) => ({ towTeam, records: teamRecords }));

    return { status, towTeamGroups };
  });
}

export function computeStatusCounts(validated: ComplaintRecord[]): StatusCounts {
  const counts = Object.fromEntries(STATUSES.map((s) => [s, 0])) as StatusCounts;
  for (const r of validated) {
    counts[r.status] += 1;
  }
  return counts;
}
