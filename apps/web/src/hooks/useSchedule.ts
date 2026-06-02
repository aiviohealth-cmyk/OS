import { useCallback, useState } from "react";

export interface ScheduleTask {
  id: string;
  tourId: string;
  patientId: string;
  patientName: string;
  address: string;
  scheduledTime: Date;
  duration: number; // minutes
  status: "pending" | "in-progress" | "completed";
  careType: string;
  notes?: string;
  requiredQualification?:
    | "lg2"
    | "fachkraft"
    | "hilfskraft"
    | "betreuung"
    | "hauswirtschaft"
    | "verwaltung";
  providedQualification?:
    | "lg2"
    | "fachkraft"
    | "hilfskraft"
    | "betreuung"
    | "hauswirtschaft"
    | "verwaltung";
}

export interface ScheduleState {
  tasks: ScheduleTask[];
  selectedTaskId: string | null;
  loading: boolean;
  error: string | null;
}

// Mock data for development
const mockTasks: ScheduleTask[] = [
  {
    id: "task-1",
    tourId: "tour-1",
    patientId: "patient-1",
    patientName: "Maria Schmidt",
    address: "Hauptstr. 42, 10115 Berlin",
    scheduledTime: new Date(2026, 3, 28, 8, 30),
    duration: 45,
    status: "pending",
    careType: "SGB XI - Pflegeleistung",
    notes: "Wundversorgung erforderlich",
    requiredQualification: "fachkraft",
    providedQualification: "fachkraft",
  },
  {
    id: "task-2",
    tourId: "tour-1",
    patientId: "patient-2",
    patientName: "Hans Müller",
    address: "Kurfürstendamm 99, 10709 Berlin",
    scheduledTime: new Date(2026, 3, 28, 9, 30),
    duration: 30,
    status: "pending",
    careType: "SGB V - Krankenpflege",
    requiredQualification: "fachkraft",
    providedQualification: "hilfskraft", // Konflikt
  },
  {
    id: "task-3",
    tourId: "tour-1",
    patientId: "patient-3",
    patientName: "Anna Weber",
    address: "Unter den Linden 10, 10117 Berlin",
    scheduledTime: new Date(2026, 3, 28, 10, 30),
    duration: 60,
    status: "pending",
    careType: "SGB XI - Pflegeleistung",
    requiredQualification: "lg2",
    providedQualification: "lg2",
  },
];

export function useSchedule() {
  const [state, setState] = useState<ScheduleState>({
    tasks: mockTasks,
    selectedTaskId: null,
    loading: false,
    error: null,
  });

  const selectTask = useCallback((taskId: string | null) => {
    setState((prev) => ({ ...prev, selectedTaskId: taskId }));
  }, []);

  const updateTaskStatus = useCallback((taskId: string, status: ScheduleTask["status"]) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) => (task.id === taskId ? { ...task, status } : task)),
    }));
  }, []);

  const getTodaysTasks = useCallback(() => {
    const today = new Date();
    return state.tasks.filter((task) => {
      const taskDate = new Date(task.scheduledTime);
      return (
        taskDate.getDate() === today.getDate() &&
        taskDate.getMonth() === today.getMonth() &&
        taskDate.getFullYear() === today.getFullYear()
      );
    });
  }, [state.tasks]);

  return {
    ...state,
    selectTask,
    updateTaskStatus,
    getTodaysTasks,
  };
}
