import type React from "react";

interface PflegegradBadgeProps {
  value: number | string;
  className?: string;
}

export const PflegegradBadge: React.FC<PflegegradBadgeProps> = ({ value, className }) => {
  const numeric =
    typeof value === "string" ? Number.parseInt(value.replace(/\D/g, ""), 10) || 1 : value;
  const displayValue = `PG${numeric}`;

  const style: React.CSSProperties = {
    backgroundColor: "rgba(107,114,128,0.13)",
    color: "#374151",
    borderRadius: "4mm",
    fontWeight: 700,
    fontSize: "8pt",
    padding: "4px 8px",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
  };

  return (
    <span style={style} className={className} aria-label={`Pflegegrad ${displayValue}`}>
      {displayValue}
    </span>
  );
};

PflegegradBadge.displayName = "PflegegradBadge";
