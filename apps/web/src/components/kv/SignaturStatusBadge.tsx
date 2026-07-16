"use client";

import type React from "react";

export type SignatureStatus = "none" | "sent" | "signed" | "uploaded";

interface SignaturStatusBadgeProps {
  status: SignatureStatus;
  size?: "sm" | "md";
}

const config: Record<SignatureStatus, { label: string; classes: string; dot: string }> = {
  none: {
    label: "Keine Signatur",
    classes: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400",
    dot: "bg-gray-400",
  },
  sent: {
    label: "Ausstehend",
    classes: "bg-primary-100 text-primary-800 dark:bg-primary-900 dark:text-primary-200",
    dot: "bg-primary-500",
  },
  signed: {
    label: "Signiert",
    classes: "bg-success-100 text-success-800 dark:bg-success-900 dark:text-success-200",
    dot: "bg-success-500",
  },
  uploaded: {
    label: "Hochgeladen",
    classes: "bg-primary-100 text-primary-800 dark:bg-primary-900 dark:text-primary-200",
    dot: "bg-primary-500",
  },
};

export const SignaturStatusBadge: React.FC<SignaturStatusBadgeProps> = ({
  status,
  size = "md",
}) => {
  const { label, classes, dot } = config[status];
  const sizeClass = size === "sm" ? "px-2 py-1 text-xs" : "px-3 py-1.5 text-sm";

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium rounded-sm ${classes} ${sizeClass}`}
    >
      <span className={`inline-block w-1.5 h-1.5 rounded-full ${dot}`} />
      {label}
    </span>
  );
};

SignaturStatusBadge.displayName = "SignaturStatusBadge";
