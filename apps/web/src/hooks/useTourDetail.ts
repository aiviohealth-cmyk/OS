import { useState, useCallback, useEffect } from "react";
import type { ScheduleTask } from "./useSchedule";

export interface TourDetail extends ScheduleTask {
  checkInTime?: Date;
  checkOutTime?: Date;
  elapsedMinutes: number;
  tasks: CareTask[];
}

export interface CareTask {
  id: string;
  title: string;
  description?: string;
  completed: boolean;
  requiresDocumentation: boolean;
}

export function useTourDetail(task: ScheduleTask | null) {
  const [tourDetail, setTourDetail] = useState<TourDetail | null>(null);
  const [elapsedMinutes, setElapsedMinutes] = useState(0);

  // Initialize tour detail from task
  useEffect(() => {
    if (task) {
      setTourDetail({
        ...task,
        checkInTime: new Date(),
        elapsedMinutes: 0,
        tasks: [
<<<<<<< HEAD
          { id: "1", title: "Patient begrüßen", completed: false, requiresDocumentation: false },
          { id: "2", title: "Vitalzeichen prüfen", completed: false, requiresDocumentation: true },
=======
          {
            id: "1",
            title: "Patient begrüßen",
            completed: false,
            requiresDocumentation: false,
          },
          {
            id: "2",
            title: "Vitalzeichen prüfen",
            completed: false,
            requiresDocumentation: true,
          },
>>>>>>> develop
          {
            id: "3",
            title: "Medikation verabreichen",
            completed: false,
            requiresDocumentation: true,
          },
<<<<<<< HEAD
          { id: "4", title: "Wundversorgung", completed: false, requiresDocumentation: true },
=======
          {
            id: "4",
            title: "Wundversorgung",
            completed: false,
            requiresDocumentation: true,
          },
>>>>>>> develop
        ],
      });
    }
  }, [task]);

  // Timer effect
  useEffect(() => {
    if (!tourDetail || tourDetail.checkOutTime) return;

    const interval = setInterval(() => {
      setElapsedMinutes((prev) => prev + 1);
      setTourDetail((prev) => (prev ? { ...prev, elapsedMinutes: prev.elapsedMinutes + 1 } : null));
    }, 60000); // Update every minute

    return () => clearInterval(interval);
  }, [tourDetail, tourDetail?.checkOutTime]);

  const toggleTask = useCallback((taskId: string) => {
    setTourDetail((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, completed: !t.completed } : t)),
      };
    });
  }, []);

  const checkOut = useCallback(() => {
    setTourDetail((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        checkOutTime: new Date(),
      };
    });
  }, []);

  return {
    tourDetail,
    toggleTask,
    checkOut,
  };
}
