"use client";

import type { ReactNode } from "react";
import { useLoadingState, type LoadingState as LoadingStateType } from "@/hooks/useLoadingState";
import { Spinner } from "./Spinner";
import { SkeletonGrid } from "../dienstplanung/SkeletonGrid";

interface LoadingStateContainerProps {
  startTime: number;
  children: ReactNode;
  fallback?: ReactNode;
}

export function LoadingStateContainer({
  startTime,
  children,
  fallback,
}: LoadingStateContainerProps) {
  const loadingState = useLoadingState({ startTime });

  if (loadingState === "idle") {
    return null;
  }

  if (loadingState === "spinner") {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <Spinner size="lg" />
      </div>
    );
  }

  if (loadingState === "skeleton") {
    return <SkeletonGrid />;
  }

  if (loadingState === "skeleton-progress") {
    return (
      <div className="space-y-4">
        <SkeletonGrid />
        {fallback || (
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div className="bg-brand-ink h-2 rounded-full animate-pulse" style={{ width: "50%" }} />
          </div>
        )}
      </div>
    );
  }

  return <>{children}</>;
}

export { useLoadingState };
export type { LoadingStateType as LoadingState };
