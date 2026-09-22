"use client";

import type { TicketAssignee } from "@/lib/types/tickets";

interface AssigneeBadgeProps {
  assignee: TicketAssignee;
}

export function AssigneeBadge({ assignee }: AssigneeBadgeProps) {
  if (assignee.type === "ki_mira") {
    return (
      <div className="flex items-center gap-1.5">
        <div className="flex gap-[2px] items-center h-[18px]">
          <span className="w-[3px] h-[18px] rounded-full bg-[#FF0000] opacity-60" />
          <span className="w-[3px] h-[18px] rounded-full bg-[#00FF00] opacity-60" />
          <span className="w-[3px] h-[18px] rounded-full bg-[#0000FF] opacity-60" />
        </div>
        <span className="text-[13px] font-medium text-[#0A0A0F]">KI Mira</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1.5">
      <div className="w-6 h-6 rounded-full bg-[#0A0A0F] flex items-center justify-center text-white text-[10px] font-medium shrink-0">
        {assignee.shortName?.charAt(0) ?? assignee.name.charAt(0)}
      </div>
      <span className="text-[13px] text-[#374151] truncate">{assignee.shortName ?? assignee.name}</span>
    </div>
  );
}
