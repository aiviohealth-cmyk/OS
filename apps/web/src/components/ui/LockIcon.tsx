import { Lock, Unlock } from "lucide-react";

export interface LockIconProps {
  isOpen?: boolean;
  strokeWidth?: number;
  className?: string;
}

export function LockIcon({ isOpen = false, strokeWidth = 1.5, className = "" }: LockIconProps) {
  const Icon = isOpen ? Unlock : Lock;

  return <Icon strokeWidth={strokeWidth} className={className} />;
}
