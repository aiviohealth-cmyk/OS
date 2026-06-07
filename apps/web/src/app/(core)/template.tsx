"use client";

import type { ReactNode } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";

interface TemplateProps {
  children: ReactNode;
}

export default function Template({ children }: TemplateProps) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <div className={`page-transition-in${shouldReduceMotion ? " transition-none duration-0" : ""}`}>
      {children}
    </div>
  );
}
