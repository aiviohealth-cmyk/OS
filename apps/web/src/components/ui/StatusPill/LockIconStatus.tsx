import { LockIcon } from "@/components/ui/LockIcon";
import { StatusPill } from "../StatusPill";

interface LockIconStatusProps {
  status: "active" | "inactive" | "draft" | "planned" | "live" | "conflict" | "waiting";
  size?: "sm" | "md";
  className?: string;
}

export function LockIconStatus({ status, size = "md", className = "" }: LockIconStatusProps) {
  const baseClasses = size === "sm" ? "gap-1 px-1.5 py-0.5 text-xs" : "gap-1.5 px-2 py-1 text-sm";

  return (
    <StatusPill status={status} size={size} className={className}>
      <LockIcon className={`h-3 w-3 ${size === "sm" ? "h-2 w-2" : "h-3 w-3"}`} />
    </StatusPill>
  );
}
