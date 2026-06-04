import type { ScheduleTask } from "@/hooks/useSchedule";
import { AlertTriangle } from "lucide-react";
import type React from "react";
import { Badge } from "../atoms/Badge";
import { Button } from "../atoms/Button";
import { Card, CardContent, CardFooter } from "../molecules/Card";
import { QPillDisplay } from "../ui/QPill";
import { StatusPill } from "../ui/StatusPill";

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
    pending: "planned" as const,
    "in-progress": "live" as const,
    in_progress: "live" as const,
    completed: "inactive" as const,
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
                  <span className="text-caption text-gray-600 dark:text-gray-400">
                    ({task.duration} min)
                  </span>
                </div>
              </div>
              <StatusPill status={statusMap[task.status]} size="sm" />
            </div>

            {/* Patient Info */}
            <div>
              <h3 className="text-h3 font-semibold text-gray-900 dark:text-gray-50">
                {task.patientName}
              </h3>
              <p className="text-caption text-gray-600 dark:text-gray-400 mt-1">{task.address}</p>
            </div>

            {/* Care Type Badge */}
            <div className="flex gap-2 flex-wrap">
              <Badge variant="info" size="sm">
                {task.careType}
              </Badge>
              {task.notes && (
                <Badge variant="warning" size="sm">
                  <AlertTriangle className="inline-block w-3 h-3 mr-1" />
                  {task.notes}
                </Badge>
              )}
            </div>

            {/* Q-Pillen (Required + Provided) */}
            {(task.requiredQualification || task.providedQualification) && (
              <div className="pt-2">
                <QPillDisplay
                  requiredQualification={task.requiredQualification}
                  providedQualification={task.providedQualification}
                  size="sm"
                />
              </div>
            )}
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
