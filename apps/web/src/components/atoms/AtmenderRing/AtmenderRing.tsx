"use client";

import { useReducedMotion } from "@/hooks/useReducedMotion";

interface AtmenderRingProps {
  size?: "sm" | "md" | "lg" | "xl";
  darkCore?: boolean;
  onClick?: () => void;
  className?: string;
}

export function AtmenderRing({
  size = "md",
  darkCore = false,
  onClick,
  className = "",
}: AtmenderRingProps) {
  const prefersReducedMotion = useReducedMotion();

  const sizeClasses = {
    sm: "w-8 h-8",
    md: "w-10 h-10",
    lg: "w-14 h-14",
    xl: "w-[140px] h-[140px] md:w-[200px] md:h-[200px]",
  };

  const shadowClasses = {
    sm: "",
    md: "",
    lg: "shadow-[0_4px_12px_rgba(128,0,255,0.35)]",
    xl: "shadow-[0_0_50px_rgba(255,100,150,0.30),0_0_120px_rgba(120,180,255,0.22)]",
  };

  const coreBackground = darkCore
    ? "radial-gradient(circle at 50% 42%, #050507 0%, #000000 60%)"
    : "radial-gradient(circle at 50% 42%, rgba(255, 255, 255, 1) 0%, rgba(248, 248, 252, 1) 60%)";

  const innerGlowBlendMode = darkCore ? "screen" : "multiply";
  const innerGlowOpacity = darkCore ? 0.85 : 0.75;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="KI-Assistent öffnen"
      className={`relative overflow-hidden rounded-full ${sizeClasses[size]} ${shadowClasses[size]} focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-black ${className}`}
    >
      {/* ring-wrap: breathe 3.8s ease-in-out */}
      <div
        className="relative w-full h-full"
        style={{
          animation: prefersReducedMotion ? "none" : "breathe 3.8s ease-in-out infinite",
        }}
      >
        {/* disc: 42-stop conic-gradient, spin 18s linear, blur(0.6px) */}
        <div
          className="absolute inset-0 rounded-full"
          style={{
            background:
              "conic-gradient(from -90deg, #ff0040, #ff1a1a, #ff3300, #ff4d00, #ff6600, #ff8000, #ff9500, #ffab00, #ffc000, #ffd400, #ffe800, #fff200, #f0ff00, #c8ff00, #9eff00, #6dff00, #3aff00, #00ff2e, #00ff5e, #00ff8a, #00ffae, #00ffce, #00ffe6, #00f0ff, #00d2ff, #00a8ff, #007cff, #0050ff, #1a2eff, #3d12ff, #5e00ff, #7a00ff, #9500ff, #b000ff, #cb00ff, #e600ff, #ff00ee, #ff00cf, #ff00a8, #ff007e, #ff0058, #ff0040)",
            animation: prefersReducedMotion ? "none" : "spin 18s linear infinite",
            filter: "blur(0.6px)",
            boxShadow: darkCore
              ? "0 0 50px rgba(255, 100, 150, 0.30), 0 0 120px rgba(120, 180, 255, 0.22)"
              : "0 0 50px rgba(255, 100, 150, 0.25), 0 0 100px rgba(120, 180, 255, 0.18)",
          }}
        />

        {/* ripple: 70% border-only, 3x with animation-delay (0s, 2.2s, 4.4s) */}
        {[0, 2200, 4400].map((delay) => (
          <div
            key={delay}
            className="absolute inset-[15%] rounded-full border-2"
            style={{
              borderColor: "rgba(255, 100, 150, 0.6)",
              animation: prefersReducedMotion
                ? "none"
                : "ripple 6.6s cubic-bezier(0, 0.2, 0.8, 1) infinite",
              animationDelay: `${delay}ms`,
              opacity: 0,
            }}
          />
        ))}

        {/* inner-glow: 78% blur(28px), inward-mask, mix-blend-mode based on darkCore */}
        <div
          className="absolute inset-[11%] rounded-full"
          style={{
            background:
              "conic-gradient(from 0deg, #ff006e, #ff4500, #ff9900, #ffd700, #00dd44, #00bbff, #7b2fff, #ff006e)",
            filter: "blur(28px)",
            WebkitMask:
              "radial-gradient(circle, transparent 0%, transparent 30%, rgba(0,0,0,0.4) 60%, rgba(0,0,0,0.85) 85%, #000 100%)",
            mask: "radial-gradient(circle, transparent 0%, transparent 30%, rgba(0,0,0,0.4) 60%, rgba(0,0,0,0.85) 85%, #000 100%)",
            mixBlendMode: innerGlowBlendMode,
            opacity: innerGlowOpacity,
            animation: prefersReducedMotion ? "none" : "spin-rev 12s linear infinite",
          }}
        />

        {/* core: 78% based on darkCore variant */}
        <div
          data-ring-core
          className="absolute inset-[11%] rounded-full flex items-center justify-center"
          style={{
            background: coreBackground,
            animation: prefersReducedMotion
              ? "none"
              : "close-inward 6.5s cubic-bezier(0.65, 0, 0.35, 1) infinite",
          }}
        >
          <svg
            aria-hidden="true"
            className={`w-[40%] h-[40%] ${darkCore ? "text-white" : "text-brand-ink"}`}
            fill="currentColor"
            viewBox="0 0 24 24"
          >
            <path d="M12 2L9.5 9.5L2 12L9.5 14.5L12 22L14.5 14.5L22 12L14.5 9.5L12 2Z" />
          </svg>
        </div>
      </div>
    </button>
  );
}
