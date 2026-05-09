"use client";

import { useEffect, useState, useRef } from "react";
import { apiClient } from "@/lib/api/client";
import { useAuth } from "@/hooks/useAuth";

interface Task {
  id: string;
  title: string;
  description: string | null;
  dueDate: string | null;
  status: "open" | "done";
  assigneeUserId: string | null;
  createdByUserId: string;
  createdAt: string;
  assigneeFirstName: string | null;
  assigneeLastName: string | null;
}

interface AssignableUser {
  id: string;
  firstName: string;
  lastName: string;
  role: string;
}

type View = "inbox" | "outbox";

export default function AufgabenPage() {
  const { user } = useAuth();
  const [view, setView] = useState<View>("inbox");
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [assignableUsers, setAssignableUsers] = useState<AssignableUser[]>([]);
  const [form, setForm] = useState({
    title: "",
    description: "",
    dueDate: "",
    assigneeUserId: "",
  });
  const [saving, setSaving] = useState(false);
  const [undoTask, setUndoTask] = useState<{
    id: string;
    timer: ReturnType<typeof setTimeout>;
  } | null>(null);
  const modalRef = useRef<HTMLDialogElement>(null);

  async function fetchTasks() {
    setLoading(true);
    try {
      const data = await apiClient.get<Task[]>(`/api/v1/tasks?view=${view}`);
      setTasks(data);
    } finally {
      setLoading(false);
    }
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: fetchTasks is stable per component mount; only re-run on view change
  useEffect(() => {
    fetchTasks();
  }, [view]);

  async function openModal() {
    setShowModal(true);
    if (assignableUsers.length === 0) {
      try {
        const data = await apiClient.get<AssignableUser[]>(
          "/api/v1/tasks/assignable-users",
        );
        setAssignableUsers(data);
      } catch {}
    }
  }

  function closeModal() {
    setShowModal(false);
    setForm({ title: "", description: "", dueDate: "", assigneeUserId: "" });
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      await apiClient.post("/api/v1/tasks", {
        title: form.title.trim(),
        description: form.description.trim() || undefined,
        dueDate: form.dueDate
          ? new Date(form.dueDate).toISOString()
          : undefined,
        assigneeUserId: form.assigneeUserId || undefined,
      });
      closeModal();
      fetchTasks();
    } finally {
      setSaving(false);
    }
  }

  async function toggleDone(task: Task) {
    const newStatus = task.status === "done" ? "open" : "done";

    // Optimistic update
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, status: newStatus } : t)),
    );

    if (newStatus === "done") {
      // 5s undo window
      const timer = setTimeout(async () => {
        setUndoTask(null);
        try {
          await apiClient.patch(`/api/v1/tasks/${task.id}`, { status: "done" });
        } catch {
          setTasks((prev) =>
            prev.map((t) => (t.id === task.id ? { ...t, status: "open" } : t)),
          );
        }
      }, 5000);
      setUndoTask((prev) => {
        if (prev) clearTimeout(prev.timer);
        return { id: task.id, timer };
      });
    } else {
      if (undoTask?.id === task.id) {
        clearTimeout(undoTask.timer);
        setUndoTask(null);
      }
      try {
        await apiClient.patch(`/api/v1/tasks/${task.id}`, { status: "open" });
      } catch {
        setTasks((prev) =>
          prev.map((t) => (t.id === task.id ? { ...t, status: "done" } : t)),
        );
      }
    }
  }

  function handleUndo() {
    if (!undoTask) return;
    clearTimeout(undoTask.timer);
    setUndoTask(null);
    setTasks((prev) =>
      prev.map((t) => (t.id === undoTask.id ? { ...t, status: "open" } : t)),
    );
  }

  async function handleDelete(id: string) {
    try {
      await apiClient.delete(`/api/v1/tasks/${id}`);
      setTasks((prev) => prev.filter((t) => t.id !== id));
    } catch {}
  }

  function fmtDate(iso: string | null): string {
    if (!iso) return "";
    return new Date(iso).toLocaleDateString("de-DE", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  }

  function isOverdue(iso: string | null): boolean {
    if (!iso) return false;
    return new Date(iso) < new Date();
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 px-4 sm:px-6 py-4 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-50">
          Aufgaben
        </h1>
      </div>

      {/* Tabs */}
      <div className="flex gap-0 border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 sm:px-6">
        {(["inbox", "outbox"] as View[]).map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => setView(v)}
            className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
              view === v
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
            }`}
          >
            {v === "inbox" ? "Mir zugewiesen" : "Von mir erstellt"}
          </button>
        ))}
      </div>

      <div className="p-4 sm:p-6">
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <p className="text-slate-400">Laden…</p>
          </div>
        ) : tasks.length === 0 ? (
          <div className="text-center py-16 text-slate-400">
            <p className="text-lg">Keine Aufgaben</p>
            <p className="text-sm mt-1">
              Erstelle eine neue Aufgabe mit dem + Button
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {tasks.map((task) => (
              <div
                key={task.id}
                className={`bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-4 flex items-start gap-3 transition-opacity ${
                  task.status === "done" ? "opacity-60" : ""
                }`}
              >
                <button
                  type="button"
                  aria-label={
                    task.status === "done"
                      ? "Als offen markieren"
                      : "Als erledigt markieren"
                  }
                  onClick={() => toggleDone(task)}
                  className={`mt-0.5 w-5 h-5 rounded border-2 shrink-0 flex items-center justify-center transition-colors ${
                    task.status === "done"
                      ? "bg-blue-600 border-blue-600 text-white"
                      : "border-slate-300 dark:border-slate-600 hover:border-blue-500"
                  }`}
                >
                  {task.status === "done" && (
                    <svg
                      className="w-3 h-3"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={3}
                      viewBox="0 0 24 24"
                      aria-hidden={true}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                  )}
                </button>

                <div className="flex-1 min-w-0">
                  <p
                    className={`font-medium text-slate-900 dark:text-slate-50 ${task.status === "done" ? "line-through" : ""}`}
                  >
                    {task.title}
                  </p>
                  {task.description && (
                    <p className="text-sm text-slate-500 mt-0.5 truncate">
                      {task.description}
                    </p>
                  )}
                  <div className="flex items-center gap-3 mt-1 flex-wrap">
                    {task.dueDate && (
                      <span
                        className={`text-xs ${isOverdue(task.dueDate) && task.status === "open" ? "text-red-500 font-medium" : "text-slate-400"}`}
                      >
                        Fällig: {fmtDate(task.dueDate)}
                      </span>
                    )}
                    {task.assigneeFirstName && (
                      <span className="text-xs text-slate-400">
                        → {task.assigneeFirstName} {task.assigneeLastName}
                      </span>
                    )}
                  </div>
                </div>

                {view === "outbox" && (
                  <button
                    type="button"
                    aria-label="Aufgabe löschen"
                    onClick={() => handleDelete(task.id)}
                    className="text-slate-400 hover:text-red-500 transition-colors shrink-0 p-1"
                  >
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                      viewBox="0 0 24 24"
                      aria-hidden={true}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Undo toast */}
      {undoTask && (
        <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-3 z-50">
          <span className="text-sm">Als erledigt markiert</span>
          <button
            type="button"
            onClick={handleUndo}
            className="text-blue-400 hover:text-blue-300 text-sm font-semibold"
          >
            Rückgängig
          </button>
        </div>
      )}

      {/* FAB */}
      <button
        type="button"
        onClick={openModal}
        aria-label="Neue Aufgabe erstellen"
        className="fixed bottom-20 md:bottom-6 right-4 md:right-6 w-14 h-14 rounded-full bg-blue-600 text-white shadow-lg flex items-center justify-center hover:bg-blue-700 active:scale-95 transition-all z-40"
      >
        <svg
          className="w-6 h-6"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.5}
          viewBox="0 0 24 24"
          aria-hidden={true}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 4v16m8-8H4"
          />
        </svg>
      </button>

      {/* Create Modal */}
      {showModal && (
        // biome-ignore lint/a11y/useKeyWithClickEvents: backdrop dismiss is pointer-only by design
        <div
          className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <dialog
            ref={modalRef}
            open
            className="w-full sm:max-w-md bg-white dark:bg-slate-900 rounded-t-2xl sm:rounded-2xl p-6 m-0 border-0 shadow-2xl"
            aria-labelledby="modal-title"
          >
            <h2
              id="modal-title"
              className="text-lg font-semibold text-slate-900 dark:text-slate-50 mb-4"
            >
              Neue Aufgabe
            </h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label
                  className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1"
                  htmlFor="task-title"
                >
                  Titel *
                </label>
                <input
                  id="task-title"
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, title: e.target.value }))
                  }
                  placeholder="Was muss erledigt werden?"
                  className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label
                  className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1"
                  htmlFor="task-desc"
                >
                  Beschreibung
                </label>
                <textarea
                  id="task-desc"
                  rows={2}
                  value={form.description}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, description: e.target.value }))
                  }
                  placeholder="Optionale Details…"
                  className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                />
              </div>

              <div>
                <label
                  className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1"
                  htmlFor="task-due"
                >
                  Fälligkeitsdatum
                </label>
                <input
                  id="task-due"
                  type="date"
                  value={form.dueDate}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, dueDate: e.target.value }))
                  }
                  className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label
                  className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1"
                  htmlFor="task-assignee"
                >
                  Zugewiesen an
                </label>
                <select
                  id="task-assignee"
                  value={form.assigneeUserId}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, assigneeUserId: e.target.value }))
                  }
                  className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Niemandem zugewiesen</option>
                  {assignableUsers
                    .filter((u) => u.id !== user?.id)
                    .map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.firstName} {u.lastName}
                      </option>
                    ))}
                </select>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  Abbrechen
                </button>
                <button
                  type="submit"
                  disabled={saving || !form.title.trim()}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {saving ? "Speichern…" : "Erstellen"}
                </button>
              </div>
            </form>
          </dialog>
        </div>
      )}
    </div>
  );
}
