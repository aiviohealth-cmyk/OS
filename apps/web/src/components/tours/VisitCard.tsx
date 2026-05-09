import React from "react";
import { Card, CardContent } from "@/components/molecules/Card";
import { Button } from "@/components/atoms/Button";
import { Badge } from "@/components/atoms/Badge";

interface VisitCardProps {
  id: string;
  patientName: string;
  patientAddress: string;
  plannedStart?: string;
  plannedDurationMin?: number;
  actualStart?: string;
  actualEnd?: string;
  status: "pending" | "active" | "completed" | "late";
  services: string[];
  onCheckIn: () => void;
  onCheckOut?: () => void;
  isLoading?: boolean;
}

export const VisitCard = React.forwardRef<HTMLDivElement, VisitCardProps>(
  (
    {
      id,
      patientName,
      patientAddress,
      plannedStart,
      plannedDurationMin,
      actualStart,
      actualEnd,
      status,
      services,
      onCheckIn,
      onCheckOut,
      isLoading = false,
    },
    ref,
  ) => {
    const statusStyles = {
      pending: "border-l-4 border-l-slate-300 bg-slate-50 dark:bg-slate-900",
      active:
        "border-l-4 border-l-success-500 bg-success-50 dark:bg-success-950",
      completed:
        "border-l-4 border-l-primary-500 bg-primary-50 dark:bg-primary-950",
      late: "border-l-4 border-l-accent-500 bg-accent-50 dark:bg-accent-950",
    };

    const statusBadgeVariant = {
      pending: "info",
      active: "success",
      completed: "success",
      late: "warning",
    } as const;

    return (
      <div ref={ref}>
        <Card interactive className={statusStyles[status]}>
          <CardContent className="p-4 sm:p-6">
            {/* Header: Patient info + status badge */}
            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <h3 className="text-h3 font-semibold text-slate-900 dark:text-slate-50">
                  {patientName}
                </h3>
                <p className="text-caption text-slate-500 dark:text-slate-400 truncate">
                  {patientAddress}
                </p>
              </div>
              <Badge variant={statusBadgeVariant[status]} size="sm">
                {status === "pending" && "Ausstehend"}
                {status === "active" && "Aktiv"}
                {status === "completed" && "Abgeschlossen"}
                {status === "late" && "Verspätet"}
              </Badge>
            </div>

            {/* Time info */}
            {plannedStart && (
              <div className="mb-3 text-body text-slate-600 dark:text-slate-300">
                {actualStart ? (
                  <>
                    <p>
                      Gestartet:{" "}
                      {new Date(actualStart).toLocaleTimeString("de-DE", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                    {!actualEnd && plannedDurationMin && (
                      <p className="text-caption text-slate-500">
                        ≈ {Math.ceil(plannedDurationMin)} Min.
                      </p>
                    )}
                  </>
                ) : (
                  <p>Geplant: {plannedStart}</p>
                )}
              </div>
            )}

            {/* Services */}
            {services.length > 0 && (
              <div className="mb-4 flex flex-wrap gap-2">
                {services.map((service) => (
                  <Badge key={service} variant="default" size="sm">
                    {service}
                  </Badge>
                ))}
              </div>
            )}

            {/* Action buttons */}
            <div className="flex gap-3 pt-4 border-t border-slate-200 dark:border-slate-700">
              {status === "pending" && (
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  onClick={onCheckIn}
                  isLoading={isLoading}
                  className="min-h-[48px]"
                >
                  Check-in
                </Button>
              )}
              {status === "active" && onCheckOut && (
                <>
                  <Button
                    variant="ghost"
                    size="lg"
                    onClick={onCheckIn}
                    disabled
                    className="flex-1"
                  >
                    ✓ Gestartet
                  </Button>
                  <Button
                    variant="primary"
                    size="lg"
                    onClick={onCheckOut}
                    isLoading={isLoading}
                    className="flex-1 min-h-[48px]"
                  >
                    Check-out
                  </Button>
                </>
              )}
              {status === "completed" && (
                <Button variant="ghost" size="lg" fullWidth disabled>
                  ✓ Abgeschlossen
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  },
);

VisitCard.displayName = "VisitCard";
