export const ROLE_TO_SHORTCODE: Record<string, string> = {
  admin: "GF",
  billing: "GF",
  coordinator: "PDL",
  caregiver: "VRS",
  pflegehilfe: "VRS",
  readonly: "VW",
  super_admin: "GF",
};

export const SHORTCODE_TO_LABEL: Record<string, string> = {
  GF: "Geschäftsführung",
  PDL: "Pflegedienstleitung",
  VRS: "Versorgung",
  VW: "Verwaltung",
};

export function resolveRoleShortcode(role: string): string {
  return ROLE_TO_SHORTCODE[role] ?? "VW";
}

export function resolveRoleLabel(role: string): string {
  const shortcode = resolveRoleShortcode(role);
  return SHORTCODE_TO_LABEL[shortcode] ?? role;
}

interface RechteprofilBadgeProps {
  role: string;
  size?: "sm" | "md";
  className?: string;
}

export function RechteprofilBadge({ role, size = "md", className = "" }: RechteprofilBadgeProps) {
  const sizeClasses = size === "sm" ? "w-6 h-6 text-xs" : "w-8 h-8 text-sm";
  const label = SHORTCODE_TO_LABEL[role] ?? role;

  return (
    <div
      className={`${sizeClasses} inline-flex items-center justify-center font-bold rounded border-2 border-brand-ink text-brand-ink ${className ?? ""}`}
      title={label}
      aria-label={role}
    >
      {role}
    </div>
  );
}
