export interface StatusPillProps {
  status: "active" | "inactive" | "draft" | "planned" | "live" | "conflict" | "waiting";
  size?: "sm" | "md";
  className?: string;
}

const STATUS_CONFIG = {
  active: {
    label: "Aktiv",
    bg: "--status-active-bg",
    text: "--status-active-text",
    border: "--status-active-border",
  },
  inactive: {
    label: "Inaktiv",
    bg: "--status-inactive-bg",
    text: "--status-inactive-text",
    border: "--status-inactive-border",
  },
  draft: {
    label: "Entwurf",
    bg: "--status-draft-bg",
    text: "--status-draft-text",
    border: "--status-draft-border",
  },
  planned: {
    label: "Geplant",
    bg: "--status-planned-bg",
    text: "--status-planned-text",
    border: "--status-planned-border",
  },
  live: {
    label: "Live",
    bg: "--status-live-bg",
    text: "--status-live-text",
    border: "--status-live-border",
  },
  conflict: {
    label: "Konflikt",
    bg: "--status-conflict-bg",
    text: "--status-conflict-text",
    border: "--status-conflict-border",
  },
  waiting: {
    label: "Wartet",
    bg: "--status-waiting-bg",
    text: "--status-waiting-text",
    border: "--status-waiting-border",
  },
} as const;

export function StatusPill({
  status,
  size = "md",
  className = "",
  children,
}: StatusPillProps & { children?: React.ReactNode }) {
  const config = STATUS_CONFIG[status];
  if (!config) return null;

  const sizeClasses = size === "sm" ? "px-2 py-0.5 text-xs" : "px-3 py-1 text-sm";

  return (
    <span
      className={`inline-flex items-center font-medium rounded-full border ${sizeClasses} ${className ?? ""}`}
      style={{
        backgroundColor: `var(${config.bg})`,
        color: `var(${config.text})`,
        borderColor: `var(${config.border})`,
      }}
    >
      {children}
      {config.label}
    </span>
  );
}
