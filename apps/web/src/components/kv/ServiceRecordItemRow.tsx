"use client";

import type React from "react";
import type { LeistungsnachweisItem } from "@/lib/api/kv";

interface ServiceRecordItemRowProps {
  item: LeistungsnachweisItem;
}

export const ServiceRecordItemRow: React.FC<ServiceRecordItemRowProps> = ({
  item,
}) => {
  const performedTime = new Date(item.performedAt).toLocaleTimeString("de-DE", {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="flex items-start justify-between gap-3 py-3 border-b border-slate-100 dark:border-slate-700 last:border-0">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
          {item.description}
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          {performedTime} Uhr
        </p>
      </div>
      <span className="shrink-0 text-sm font-medium text-slate-700 dark:text-slate-300">
        {item.quantity}×
      </span>
    </div>
  );
};

ServiceRecordItemRow.displayName = "ServiceRecordItemRow";
