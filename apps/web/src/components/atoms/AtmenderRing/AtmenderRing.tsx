"use client";

import { useReducedMotion } from "@/hooks/useReducedMotion";

interface AtmenderRingProps {
  size?: "sm" | "md" | "lg";
  onClick?: () => void;
  className?: string;
}

export function AtmenderRing({ size = "md", onClick, className = "" }: AtmenderRingProps) {
  const prefersReducedMotion = useReducedMotion();
  const sizeClasses = {
    sm: "w-8 h-8",
    md: "w-10 h-10",
    lg: "w-14 h-14",
  };
  const shadowClasses = {
    sm: "",
    md: "",
    lg: "shadow-[0_4px_12px_rgba(128,0,255,0.35)]",
  };

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="KI-Assistent öffnen"
      className={`relative overflow-hidden rounded-full ${sizeClasses[size]} ${shadowClasses[size]} ${className}`}
    >
      {/* D7: Rainbow spin animation (6s) */}
      <div
        className="absolute inset-0 rounded-full"
        style={{
          background:
            "conic-gradient(from 0deg, #FF006E, #FF4500, #FF9900, #FFD700, #00DD44, #00BBFF, #7B2FFF, #FF006E)",
          animation: prefersReducedMotion ? "none" : "spin 6s linear infinite",
        }}
      />
      {/* D7: Breathe animation (2.4s) - KI idle pulse */}
      <div
        className="absolute inset-0 rounded-full"
        style={{
          background:
            "conic-gradient(from 0deg, #FF006E, #FF4500, #FF9900, #FFD700, #00DD44, #00BBFF, #7B2FFF, #FF006E)",
          animation: prefersReducedMotion ? "none" : "breathe 2.4s ease-in-out infinite",
          opacity: 0.85,
        }}
      />
      <div
        className="absolute inset-1 rounded-full bg-white dark:bg-[var(--surface-raised)]"
        style={{
          animation: prefersReducedMotion ? "none" : "breathe 2.4s ease-in-out infinite",
        }}
      />
    </button>
  );
}
