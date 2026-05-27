import { apiClient } from "@/lib/api/client";
import { useState, useEffect, useCallback } from "react";

export interface ReassessmentTask {
  id: string;
  patientId: string;
  patientName: string;
  title: string;
  description: string;
  dueDate: string;
  priority: "high" | "medium" | "low";
  status: "pending" | "in_progress" | "completed";
  careTransitionId: string;
  createdAt: string;
}

interface UseReassessmentTasksReturn {
  tasks: ReassessmentTask[];
  isLoading: boolean;
  isError: boolean;
  completeTask: (taskId: string) => Promise<void>;
  refetch: () => Promise<void>;
}

export function useReassessmentTasks(): UseReassessmentTasksReturn {
  const [tasks, setTasks] = useState<ReassessmentTask[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);

  const fetchTasks = useCallback(async () => {
    try {
      setIsLoading(true);
      setIsError(false);

      const response = await apiClient.get<ReassessmentTask[]>("/api/v1/tasks?filter=reassessment");
      setTasks(response);
    } catch (error) {
      console.error("Failed to fetch reassessment tasks:", error);
      setIsError(true);
      setTasks([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const completeTask = useCallback(async (taskId: string) => {
    try {
      await apiClient.patch(`/api/v1/tasks/${taskId}/complete`, {
        status: "completed",
      });
      setTasks((prev) =>
        prev.map((task) => (task.id === taskId ? { ...task, status: "completed" as const } : task))
      );
    } catch (error) {
      console.error("Failed to complete task:", error);
      throw error;
    }
  }, []);

  useEffect(() => {
    void fetchTasks();
    const id = setInterval(() => void fetchTasks(), 60_000);
    return () => clearInterval(id);
  }, [fetchTasks]);

  return {
    tasks,
    isLoading,
    isError,
    completeTask,
    refetch: fetchTasks,
  };
}
