"use client";

import type { LucideIcon } from "lucide-react";
import * as React from "react";

export interface EmptyStateKlientenProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}
