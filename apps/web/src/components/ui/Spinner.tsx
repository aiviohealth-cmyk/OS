"use client";

import { Loader2 } from "lucide-react";
import type { ComponentProps } from "react";

interface SpinnerProps extends ComponentProps<"div"> {
  size?: "sm" | "md" | "lg";
  color?: string;
}

export function Spinner({ size = "md", color, className = "", ...props }: SpinnerProps) {
  const sizeClasses = {
    sm: "w-4 h-4",
    md: "w-6 h-6",
    lg: "w-8 h-8",
  };

  const sizeValue = sizeClasses[size];

  return (
    <div className={`flex items-center justify-center ${className ?? ""}`} {...props}>
      <Loader2
        className={`${sizeValue} animate-spin`}
        style={{ color: color || "var(--brand-ink)" }}
      />
    </div>
  );
}

export type { SpinnerProps };
