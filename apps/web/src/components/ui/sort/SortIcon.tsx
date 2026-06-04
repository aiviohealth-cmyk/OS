"use client";

import { ArrowUp, ArrowDown, ArrowUpDown } from "lucide-react";
import React from "react";

interface SortIconProps {
  direction: "asc" | "desc" | null;
  className?: string;
}

export function SortIcon({ direction, className }: SortIconProps) {
  if (direction === "asc") {
    return (
      <ArrowUp className={`w-4 h-4 ${className || ""}`} style={{ color: "var(--brand-ink)" }} />
    );
  }
  if (direction === "desc") {
    return (
      <ArrowDown className={`w-4 h-4 ${className || ""}`} style={{ color: "var(--brand-ink)" }} />
    );
  }
  return (
    <ArrowUpDown className={`w-4 h-4 ${className || ""}`} style={{ color: "var(--gray-400)" }} />
  );
}
