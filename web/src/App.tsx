import { useMemo, useState } from "react";
import "./App.css";
import { Banner } from "./components/Banner";
import { ComplaintForm } from "./components/ComplaintForm";
import { RecordsTable } from "./components/RecordsTable";
import { StatusSummary } from "./components/StatusSummary";
import { DispatchList } from "./components/DispatchList";
import { NeedsCorrectionList } from "./components/NeedsCorrectionList";
import { loadRecords, saveRecords } from "./storage";
import { classifyRecords, buildDispatchGroups, computeStatusCounts } from "./dispatch";
import type { ComplaintDraft, ComplaintRecord } from "./types";

export default function App() {
  const [records, setRecords] = useState<ComplaintRecord[]>(() => loadRecords());
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [persistWarning, setPersistWarning] = useState(false);

  // Persisted at the point records actually change (not via an effect
  // watching `records`), since both handlers below already compute the
  // exact next array they're about to commit.
  function commitRecords(next: ComplaintRecord[]) {
    setRecords(next);
    setPersistWarning(!saveRecords(next));
  }

  const editing = useMemo(
    () => records.find((r) => r.taskId === editingTaskId) ?? null,
    [records, editingTaskId],
  );

  const { validated, needsCorrection } = useMemo(() => classifyRecords(records), [records]);
  const dispatchGroups = useMemo(() => buildDispatchGroups(validated), [validated]);
  const statusCounts = useMemo(() => computeStatusCounts(validated), [validated]);

  function handleSave(draft: ComplaintDraft) {
    const now = new Date().toISOString();
    const index = records.findIndex((r) => r.taskId === draft.taskId);
    const next =
      index === -1
        ? [...records, { ...draft, createdAt: now, updatedAt: now }]
        : records.map((r, i) => (i === index ? { ...r, ...draft, updatedAt: now } : r));
    commitRecords(next);
    setEditingTaskId(null);
  }

  function handleEdit(taskId: string) {
    setEditingTaskId(taskId);
    document.getElementById("complaint-form-anchor")?.scrollIntoView({ behavior: "smooth" });
  }

  function handleCancelEdit() {
    setEditingTaskId(null);
  }

  function handleDelete(taskId: string) {
    commitRecords(records.filter((r) => r.taskId !== taskId));
    if (editingTaskId === taskId) setEditingTaskId(null);
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>Abandoned Vehicle Intake &amp; Dispatch Tracker</h1>
        <p className="subtitle">
          Capture complaints, validate required evidence, and build dispatch-ready worklists.
        </p>
      </header>

      <Banner />

      {persistWarning && (
        <div className="banner banner-warning" role="alert">
          <strong>This browser's local storage is full</strong> (likely from uploaded photos), so
          the latest change may not survive a page reload. It's still visible here for the rest
          of this session — consider removing a photo from an older record, or exporting/noting
          this task's details elsewhere.
        </div>
      )}

      <main>
        <div id="complaint-form-anchor" />
        <ComplaintForm
          key={editingTaskId ?? "new"}
          records={records}
          editing={editing}
          onSave={handleSave}
          onCancel={handleCancelEdit}
          onJumpToEdit={handleEdit}
        />

        <RecordsTable records={records} onEdit={handleEdit} onDelete={handleDelete} />

        <StatusSummary counts={statusCounts} pendingCorrection={needsCorrection.length} />

        <NeedsCorrectionList items={needsCorrection} onEdit={handleEdit} />

        <DispatchList groups={dispatchGroups} />
      </main>

      <footer className="app-footer">
        Data is stored only in this browser (local storage) for this intake session. No tow team
        is contacted and no external system is updated by this app.
      </footer>
    </div>
  );
}
