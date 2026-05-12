"use client";

interface BudgetPosition {
  type: string;
  label: string;
  budgetCents?: number;
  plannedCents?: number;
  remainingCents?: number;
}

interface BudgetPanelProps {
  positions?: BudgetPosition[];
  isLoading?: boolean;
}

export function BudgetPanel({ positions, isLoading = false }: BudgetPanelProps) {
  if (isLoading) {
    return (
      <div className="rounded-lg border p-4">
        <h3 className="font-semibold mb-3">Budget-Übersicht</h3>
        <div className="space-y-2">
          {["§ 36 Pflegesachleistung", "§ 45b Entlastung", "§ 37.3", "SGB V"].map((label) => (
            <div key={label} className="flex justify-between">
              <span className="text-sm text-muted-foreground">{label}</span>
              <span className="text-sm bg-muted h-4 w-20 rounded animate-pulse" />
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground mt-3">
          Wird nach Aktivierung des Plans berechnet
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border p-4">
      <h3 className="font-semibold mb-3">Budget-Übersicht</h3>
      {positions && positions.length > 0 ? (
        <div className="space-y-3">
          {positions.map((pos) => (
            <div key={pos.label} className="flex justify-between items-center">
              <span className="text-sm text-gray-600">{pos.label}</span>
              <div className="text-right">
                {pos.budgetCents !== undefined && (
                  <div className="text-sm font-medium">{(pos.budgetCents / 100).toFixed(2)} €</div>
                )}
                {pos.plannedCents !== undefined && (
                  <div className="text-xs text-gray-500">
                    geplant: {(pos.plannedCents / 100).toFixed(2)} €
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {["§ 36 Pflegesachleistung", "§ 45b Entlastung", "§ 37.3", "SGB V"].map((label) => (
            <div key={label} className="flex justify-between">
              <span className="text-sm text-gray-600">{label}</span>
              <span className="text-sm bg-gray-200 h-4 w-20 rounded" />
            </div>
          ))}
        </div>
      )}
      <p className="text-xs text-gray-500 mt-3">Wird nach Aktivierung des Plans berechnet</p>
    </div>
  );
}
