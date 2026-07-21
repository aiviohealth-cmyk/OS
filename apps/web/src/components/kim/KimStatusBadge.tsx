interface KimStatusBadgeProps {
  status: string;
}

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  pending: {
    label: "Ausstehend",
    className: "bg-yellow-50 text-yellow-700 border border-yellow-200",
  },
  sent: {
    label: "Zugestellt",
    className: "bg-green-50 text-green-700 border border-green-200",
  },
  failed: {
    label: "Fehlgeschlagen",
    className: "bg-red-50 text-red-700 border border-red-200",
  },
};

export function KimStatusBadge({ status }: KimStatusBadgeProps) {
  const config = STATUS_CONFIG[status] ?? {
    label: status,
    className: "bg-gray-50 text-gray-600 border border-gray-200",
  };

  return (
    <span
      className={`inline-flex items-center text-xs px-2 py-0.5 rounded-full font-medium ${config.className}`}
    >
      {config.label}
    </span>
  );
}
