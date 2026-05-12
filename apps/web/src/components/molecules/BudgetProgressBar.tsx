interface BudgetProgressBarProps {
  label: string;
  used: number;
  max: number;
  remaining: number;
}

function getBarColor(used: number, max: number): string {
  if (max === 0) return "bg-gray-300";
  const pct = used / max;
  if (pct < 0.8) return "bg-green-500";
  if (pct <= 1.0) return "bg-yellow-500";
  return "bg-red-500";
}

export function BudgetProgressBar({ label, used, max, remaining }: BudgetProgressBarProps) {
  const percentage = max > 0 ? Math.min((used / max) * 100, 100) : 0;
  const isZeroBudget = max === 0;

  return (
    <div className="mb-4">
      <div className="flex items-center justify-between mb-1">
        <span className="text-sm font-medium text-gray-700">{label}</span>
        <span className="text-sm text-gray-600">
          {used.toFixed(2)} € / {max.toFixed(2)} €
        </span>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${
            isZeroBudget ? "bg-gray-400" : getBarColor(used, max)
          }`}
          style={{ width: `${percentage}%` }}
        />
      </div>
      <div className="mt-1 text-xs text-gray-500">
        noch {remaining.toFixed(2)} €{isZeroBudget && " (kein Anspruch)"}
      </div>
    </div>
  );
}
