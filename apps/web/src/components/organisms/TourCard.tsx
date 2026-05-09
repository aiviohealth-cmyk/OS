import type React from "react";
import { Card, CardContent, CardFooter } from "../molecules/Card";
import { Badge } from "../atoms/Badge";
import { StatusBadge } from "../atoms/StatusBadge";
import { Button } from "../atoms/Button";
import type { ScheduleTask } from "@/hooks/useSchedule";

interface TourCardProps {
  task: ScheduleTask;
  onSelect: () => void;
  onStart?: () => void;
  isSelected?: boolean;
}

export const TourCard: React.FC<TourCardProps> = ({
  task,
  onSelect,
  onStart,
  isSelected = false,
}) => {
  const timeString = new Date(task.scheduledTime).toLocaleTimeString("de-DE", {
    hour: "2-digit",
    minute: "2-digit",
  });

  const statusMap: Record<string, any> = {
    pending: "pending" as const,
    "in-progress": "sync-pending" as const,
    in_progress: "sync-pending" as const,
    completed: "complete" as const,
  };

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`w-full text-left transition-all ${isSelected ? "ring-2 ring-primary-500" : ""}`}
      aria-pressed={isSelected}
    >
      <Card interactive hoverable className={"transition-all"}>
        <CardContent className="py-4">
          <div className="space-y-3">
            {/* Header: Time and Status */}
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1">
                <div className="flex items-baseline gap-2">
                  <span className="text-h3 font-bold text-primary-600 dark:text-primary-400">
                    {timeString}
                  </span>
                  <span className="text-caption text-slate-600 dark:text-slate-400">
                    ({task.duration} min)
                  </span>
                </div>
              </div>
              <StatusBadge status={statusMap[task.status]} size="sm" />
            </div>

            {/* Patient Info */}
            <div>
              <h3 className="text-h3 font-semibold text-slate-900 dark:text-slate-50">
                {task.patientName}
              </h3>
              <p className="text-caption text-slate-600 dark:text-slate-400 mt-1">
                {task.address}
              </p>
            </div>

            {/* Care Type Badge */}
            <div className="flex gap-2 flex-wrap">
              <Badge variant="info" size="sm">
                {task.careType}
              </Badge>
              {task.notes && (
                <Badge variant="warning" size="sm">
                  ⚠ {task.notes}
                </Badge>
              )}
            </div>
          </div>
        </CardContent>

        {/* Action Footer */}
        {task.status === "pending" && onStart && (
          <CardFooter className="flex gap-2 justify-end">
            <Button
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                onStart();
              }}
            >
              Start Check-in
            </Button>
          </CardFooter>
        )}
      </Card>
    </button>
  );
};

TourCard.displayName = "TourCard";
