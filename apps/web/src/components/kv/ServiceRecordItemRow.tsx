"use client";

import type { LeistungsnachweisItem } from "@/lib/api/kv";
import type React from "react";

interface ServiceRecordItemRowProps {
  item: LeistungsnachweisItem;
}

export const ServiceRecordItemRow: React.FC<ServiceRecordItemRowProps> = ({ item }) => {
  const performedTime = new Date(item.performedAt).toLocaleTimeString("de-DE", {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="flex items-start justify-between gap-3 py-3 border-b border-gray-100 dark:border-gray-700 last:border-0">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
          {item.description}
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{performedTime} Uhr</p>
      </div>
      <span className="shrink-0 text-sm font-medium text-gray-700 dark:text-gray-300">
        {item.quantity}×
      </span>
    </div>
  );
};

ServiceRecordItemRow.displayName = "ServiceRecordItemRow";
