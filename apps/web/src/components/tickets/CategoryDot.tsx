"use client";

import type { TicketCategory } from "@/lib/types/tickets";

const CATEGORY_COLORS: Record<TicketCategory, string> = {
  rueckruf: "#0A0A0F",
  verordnung: "#2563EB",
  termin: "#7C3AED",
  abrechnung: "#D97706",
  krankmeldung: "#059669",
  sonstiges: "#6B7280",
  notfall: "#B91C1C",
};

interface CategoryDotProps {
  category: TicketCategory;
}

export function CategoryDot({ category }: CategoryDotProps) {
  return (
    <span
      className="w-2 h-2 rounded-full shrink-0"
      style={{ backgroundColor: CATEGORY_COLORS[category] ?? "#6B7280" }}
      aria-hidden="true"
    />
  );
}
