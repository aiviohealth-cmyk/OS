"use client";

import { useReducedMotion } from "@/hooks/useReducedMotion";
import Image from "next/image";
import { LEBENDIGER_RING_ATTACHMENT_ID } from "@/lib/constants";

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
      <span
        className="absolute inset-0 rounded-full"
        style={{
          animation: prefersReducedMotion ? "none" : "spin 6s linear infinite",
        }}
      />
      <span
        className="absolute inset-0 rounded-full"
        style={{
          animation: prefersReducedMotion ? "none" : "breathe 3.8s ease-in-out infinite",
        }}
      />
      <span
        className="absolute inset-0 rounded-full"
        style={{
          animation: prefersReducedMotion
            ? "none"
            : "close-inward 6.5s cubic-bezier(.65,0,.35,1) infinite",
        }}
      />
      <span
        className="absolute inset-0 rounded-full"
        style={{
          animation: prefersReducedMotion ? "none" : "ripple 6.5s ease-out infinite",
        }}
      />
      <Image
        src={`${process.env.NEXT_PUBLIC_API_URL}/api/attachments/${LEBENDIGER_RING_ATTACHMENT_ID}/content`}
        alt=""
        fill
        className="object-contain"
        unoptimized
      />
    </button>
  );
}
