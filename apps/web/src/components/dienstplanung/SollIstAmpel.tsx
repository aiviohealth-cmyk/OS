"use client";

export interface SollIstAmpelProps {
  soll: number;
  ist: number;
  showLabel?: boolean;
}

export function SollIstAmpel({ soll, ist, showLabel = true }: SollIstAmpelProps) {
  const diff = ist - soll;
  const diffPercent = soll > 0 ? (diff / soll) * 100 : 0;

  let colorClass = "text-gray-500";
  let bgClass = "bg-gray-100";

  if (diffPercent > 5) {
    colorClass = "text-green-600";
    bgClass = "bg-green-50";
  } else if (diffPercent < -5) {
    colorClass = "text-red-600";
    bgClass = "bg-red-50";
  } else if (diffPercent >= -5 && diffPercent <= 5) {
    colorClass = "text-amber-600";
    bgClass = "bg-amber-50";
  }

  return (
    <div
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium ${bgClass}`}
      aria-label={`Soll: ${soll} Stunden, Ist: ${ist} Stunden, Differenz: ${diff >= 0 ? "+" : ""}${diff} Stunden`}
    >
      <span className={`w-2 h-2 rounded-full ${colorClass.replace("text-", "bg-")}`} />
      {showLabel && (
        <>
          <span className="text-gray-600">{soll}h</span>
          <span className="text-gray-300">|</span>
          <span className={colorClass}>{ist}h</span>
        </>
      )}
    </div>
  );
}
