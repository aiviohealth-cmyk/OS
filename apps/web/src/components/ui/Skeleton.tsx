"use client";

import * as React from "react";
import { useEffect, useState } from "react";

export interface SkeletonProps {
  className?: string;
  loading: boolean;
  children: React.ReactNode;
  delayMs?: number;
  contentHeavy?: boolean;
}

export function Skeleton({
  className = "",
  loading,
  children,
  delayMs = 0,
  contentHeavy = false,
}: SkeletonProps) {
  const [showSkeleton, setShowSkeleton] = useState(false);
  const [isLoading, setIsLoading] = useState(loading);
  const [startTime] = React.useState(Date.now());
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (loading) {
      const timer = setTimeout(() => {
        setShowSkeleton(true);
      }, 300 - delayMs);

      const interval = setInterval(() => {
        setElapsed(Date.now() - startTime);
      }, 100);

      return () => {
        clearTimeout(timer);
        clearInterval(interval);
      };
    }
    setShowSkeleton(false);
    setElapsed(0);
  }, [loading, delayMs, startTime]);

  if (!loading || !showSkeleton) {
    return <>{children}</>;
  }

  const isLongLoading = elapsed > 2000;
  const isVeryLongLoading = elapsed > 8000;

  return (
    <div className={`relative ${className ?? ""}`}>
      <div className="absolute inset-0 animate-pulse bg-gray-100 rounded-lg" />
      <div className="invisible">{children}</div>
      {isLongLoading && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-brand-ink" />
        </div>
      )}
      {isVeryLongLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/80 rounded-lg">
          <p className="text-sm text-gray-500">Ladevorgang dauert länger als erwartet...</p>
        </div>
      )}
    </div>
  );
}

export function SkeletonLine({ className = "" }: { className?: string }) {
  return (
    <div
      className={`h-4 bg-gray-200 rounded animate-pulse ${className ?? ""}`}
      style={{
        background:
          "linear-gradient(90deg, var(--gray-200) 25%, var(--gray-100) 50%, var(--gray-200) 75%)",
        backgroundSize: "200% 100%",
        animation: "shimmer 1.5s infinite",
      }}
    />
  );
}
