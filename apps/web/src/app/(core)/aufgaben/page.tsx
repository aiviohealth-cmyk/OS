"use client";

import { useState, useEffect, useMemo } from "react";
import { apiClient } from "@/lib/api/client";
import { useToast } from "@/components/ui/Toaster";
import { EmptyState } from "@/components/ui/EmptyState";
import { OraiDatePicker } from "@/components/ui/OraiDatePicker";
import { Input } from "@/components/atoms/Input";
import { ClipboardList, Plus, Trash2, Check, X, Calendar, User, Flag } from "lucide-react";

interface Task {
  id: string;
  title: string;
  description: string;
  dueDate: string | null;
  status: "pending" | "in_progress" | "completed" | "cancelled";
  type: "reassessment_48h" | "hkp_alert" | "general";
  priority: "low" | "medium" | "high" | "urgent";
  assigneeId: string | null;
  assigneeFirstName: string | null;
  assigneeLastName: string | null;
  createdAt: string;
  updatedAt: string;
}

interface StaffMember {
  id: string;
  firstName: string;
  lastName: string;
}

const PRIORITY_CONFIG = {
  low: { label: "Niedrig", color: "bg-blue-100 text-blue-800" },
  medium: { label: "Mittel", color: "bg-yellow-100 text-yellow-800" },
  high: { label: "Hoch", color: "bg-orange-100 text-orange-800" },
  urgent: { label: "Dringend", color: "bg-red-100 text-red-800" },
};

const STATUS_CONFIG = {
  pending: { label: "Ausstehend", color: "bg-gray-100 text-gray-800" },
  in_progress: { label: "In Arbeit", color: "bg-blue-100 text-blue-800" },
  completed: { label: "Erledigt", color: "bg-green-100 text-green-800" },
  cancelled: { label: "Abgebrochen", color: "bg-red-100 text-red-800" },
};

export default function AufgabenPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const toast = useToast();

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    assigneeId: "",
    type: "general" as Task["type"],
    priority: "medium" as Task["priority"],
  });
  const [dueDateDate, setDueDateDate] = useState<Date | null | undefined>(null);
  const [dueDateTime, setDueDateTime] = useState("");
  const dueDate = useMemo(() => {
    if (!dueDateDate) return "";
    const d = new Date(dueDateDate);
    const [h, m] = dueDateTime.split(":").map(Number);
    d.setHours(h || 0, m || 0, 0, 0);
    return d.toISOString();
  }, [dueDateDate, dueDateTime]);

  useEffect(() => {
    fetchTasks();
    fetchStaff();
  }, []);

  const fetchTasks = async () => {
    try {
      setIsLoading(true);
      const response = await apiClient.get<Task[]>("/api/v1/tasks");
      setTasks(response || []);
    } catch (error) {
      console.error("Failed to fetch tasks:", error);
      toast.error("Aufgaben konnten nicht geladen werden");
      setTasks([]);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchStaff = async () => {
    try {
      const response = await apiClient.get<StaffMember[]>("/api/v1/tasks/assignable-staff");
      setStaff(response || []);
    } catch (error) {
      console.error("Failed to fetch staff:", error);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreating(true);

    try {
      const payload = {
        title: formData.title,
        description: formData.description || undefined,
        dueDate: dueDate || undefined,
        assigneeId: formData.assigneeId || undefined,
        type: formData.type,
        priority: formData.priority,
      };

      await apiClient.post<Task>("/api/v1/tasks", payload);
      toast.success("Aufgabe erfolgreich erstellt");
      setShowCreateForm(false);
      setFormData({
        title: "",
        description: "",
        assigneeId: "",
        type: "general",
        priority: "medium",
      });
      setDueDateDate(null);
      setDueDateTime("");
      fetchTasks();
    } catch (error) {
      console.error("Failed to create task:", error);
      toast.error("Aufgabe konnte nicht erstellt werden");
    } finally {
      setIsCreating(false);
    }
  };

  const handleUpdateTask = async (taskId: string, updates: Partial<Task>) => {
    try {
      await apiClient.patch(`/api/v1/tasks/${taskId}`, updates);
      toast.success("Aufgabe aktualisiert");
      fetchTasks();
    } catch (error) {
      console.error("Failed to update task:", error);
      toast.error("Aktualisierung fehlgeschlagen");
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!confirm("Möchten Sie diese Aufgabe wirklich löschen?")) return;

    try {
      await apiClient.delete(`/api/v1/tasks/${taskId}`);
      toast.success("Aufgabe gelöscht");
      fetchTasks();
    } catch (error) {
      console.error("Failed to delete task:", error);
      toast.error("Löschen fehlgeschlagen");
    }
  };

  const handleCompleteTask = async (taskId: string) => {
    await handleUpdateTask(taskId, { status: "completed" });
  };

  const filteredTasks = tasks;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
        <p className="text-gray-500 dark:text-gray-400">Laden...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Aufgaben</h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              Verwalten Sie Ihre Aufgaben und To-Dos
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCreateForm(!showCreateForm)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-brand-ink text-white rounded-lg hover:bg-brand-slate transition-colors min-h-[44px] min-w-[44px] justify-center"
          >
            <Plus className="w-5 h-5" />
            <span className="hidden sm:inline">Neue Aufgabe</span>
          </button>
        </div>

        {/* Create Form */}
        {showCreateForm && (
          <div className="bg-white dark:bg-gray-900 rounded-lg shadow-md p-6 mb-6">
            <h2 className="text-lg font-semibold mb-4">Neue Aufgabe erstellen</h2>
            <form onSubmit={handleCreateTask} className="space-y-4">
              <div>
                <label htmlFor="title" className="block text-sm font-medium mb-1">
                  Titel *
                </label>
                <input
                  id="title"
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-md dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-brand-ink min-h-[44px]"
                  placeholder="Aufgabentitel"
                />
              </div>

              <div>
                <label htmlFor="description" className="block text-sm font-medium mb-1">
                  Beschreibung
                </label>
                <textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-md dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-brand-ink"
                  placeholder="Beschreibung der Aufgabe"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <OraiDatePicker
                    label="Fälligkeitsdatum"
                    value={dueDateDate}
                    onChange={setDueDateDate}
                  />
                </div>
                <div>
                  <Input
                    label="Uhrzeit"
                    type="time"
                    value={dueDateTime}
                    onChange={(e) => setDueDateTime(e.target.value)}
                  />
                </div>

                <div>
                  <label htmlFor="assigneeId" className="block text-sm font-medium mb-1">
                    Zugewiesen an
                  </label>
                  <select
                    id="assigneeId"
                    value={formData.assigneeId}
                    onChange={(e) => setFormData({ ...formData, assigneeId: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-md dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-brand-ink min-h-[44px]"
                  >
                    <option value="">Nicht zugewiesen</option>
                    {staff.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.firstName} {member.lastName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="type" className="block text-sm font-medium mb-1">
                    Typ
                  </label>
                  <select
                    id="type"
                    value={formData.type}
                    onChange={(e) =>
                      setFormData({ ...formData, type: e.target.value as Task["type"] })
                    }
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-md dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-brand-ink min-h-[44px]"
                  >
                    <option value="general">Allgemein</option>
                    <option value="reassessment_48h">Neubewertung (48h)</option>
                    <option value="hkp_alert">HKP-Alarm</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="priority" className="block text-sm font-medium mb-1">
                    Priorität
                  </label>
                  <select
                    id="priority"
                    value={formData.priority}
                    onChange={(e) =>
                      setFormData({ ...formData, priority: e.target.value as Task["priority"] })
                    }
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-md dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-brand-ink min-h-[44px]"
                  >
                    <option value="low">Niedrig</option>
                    <option value="medium">Mittel</option>
                    <option value="high">Hoch</option>
                    <option value="urgent">Dringend</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-2 pt-4">
                <button
                  type="submit"
                  disabled={isCreating}
                  className="px-4 py-2 bg-brand-ink text-white rounded-lg hover:bg-brand-slate transition-colors disabled:opacity-50 min-h-[44px]"
                >
                  Erstellen
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors min-h-[44px]"
                >
                  Abbrechen
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Task List */}
        {filteredTasks.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="Keine Aufgaben"
            description="Erstellen Sie Ihre erste Aufgabe, um zu beginnen."
            action={{
              label: "Aufgabe erstellen",
              onClick: () => setShowCreateForm(true),
            }}
          />
        ) : (
          <div className="space-y-4">
            {filteredTasks.map((task) => (
              <div
                key={task.id}
                className="bg-white dark:bg-gray-900 rounded-lg shadow-md p-4 sm:p-6"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {task.title}
                      </h3>
                      <span
                        className={`px-2 py-1 text-xs rounded-full ${
                          PRIORITY_CONFIG[task.priority].color
                        }`}
                      >
                        {PRIORITY_CONFIG[task.priority].label}
                      </span>
                      <span
                        className={`px-2 py-1 text-xs rounded-full ${
                          STATUS_CONFIG[task.status].color
                        }`}
                      >
                        {STATUS_CONFIG[task.status].label}
                      </span>
                    </div>

                    {task.description && (
                      <p className="text-gray-600 dark:text-gray-400 mb-3">{task.description}</p>
                    )}

                    <div className="flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400 flex-wrap">
                      {task.dueDate && (
                        <div className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          <span>
                            {new Date(task.dueDate).toLocaleDateString("de-DE", {
                              day: "2-digit",
                              month: "2-digit",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                      )}

                      {(task.assigneeFirstName || task.assigneeLastName) && (
                        <div className="flex items-center gap-1">
                          <User className="w-4 h-4" />
                          <span>
                            {task.assigneeFirstName} {task.assigneeLastName}
                          </span>
                        </div>
                      )}

                      <div className="flex items-center gap-1">
                        <Flag className="w-4 h-4" />
                        <span className="capitalize">{task.type}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {task.status !== "completed" && (
                      <button
                        type="button"
                        onClick={() => handleCompleteTask(task.id)}
                        className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
                        title="Als erledigt markieren"
                      >
                        <Check className="w-5 h-5" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleDeleteTask(task.id)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
                      title="Löschen"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
