"use client";

import type { ReactNode } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { usePathname } from "next/navigation";

interface TemplateProps {
  children: ReactNode;
}

export default function Template({ children }: TemplateProps) {
  const pathname = usePathname();
  const shouldReduceMotion = useReducedMotion();

  return (
    <div
      key={pathname}
      className={`page-transition-in${shouldReduceMotion ? " transition-none duration-0" : ""}`}
    >
      {children}
    </div>
  );
}
