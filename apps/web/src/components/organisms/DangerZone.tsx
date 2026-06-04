"use client";

import { Button } from "@/components/atoms/Button";
import { Card, CardContent } from "@/components/molecules/Card";

interface DangerZoneProps {
  title: string;
  description: string;
  actionLabel: string;
  onAction: () => void;
  disabled?: boolean;
}

export function DangerZone({
  title,
  description,
  actionLabel,
  onAction,
  disabled = false,
}: DangerZoneProps) {
  return (
    <Card className="border-[var(--danger-zone-border)] bg-[var(--danger-zone-bg)]">
      <CardContent className="p-4">
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
          <p className="text-sm text-gray-700">{description}</p>
          <Button
            variant="danger"
            size="sm"
            onClick={onAction}
            disabled={disabled}
            className="mt-2"
          >
            {actionLabel}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
