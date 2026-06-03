import type React from "react";

interface QPillProps {
  qualification: "lg2" | "fachkraft" | "hilfskraft" | "betreuung" | "hauswirtschaft" | "verwaltung";
  size?: "dot" | "pill" | "full";
  className?: string;
}

interface QPillDisplayProps {
  requiredQualification?:
    | "lg2"
    | "fachkraft"
    | "hilfskraft"
    | "betreuung"
    | "hauswirtschaft"
    | "verwaltung";
  providedQualification?:
    | "lg2"
    | "fachkraft"
    | "hilfskraft"
    | "betreuung"
    | "hauswirtschaft"
    | "verwaltung";
  size?: "sm" | "md";
}

interface SgbBadgeProps {
  type: "XI" | "V";
  variant?: "filled" | "outline";
  size?: "sm" | "md";
  className?: string;
}

const QUALIFICATION_CONFIG = {
  lg2: {
    label: "LG2",
    text: "Behandlungspflege",
    token: "--q-lg2",
    tint: "--q-lg2-tint",
    textHue: "--q-lg2-text",
  },
  fachkraft: {
    label: "FA",
    text: "Pflegefachkraft",
    token: "--q-fachkraft",
    tint: "--q-fachkraft-tint",
    textHue: "--q-fachkraft-text",
  },
  hilfskraft: {
    label: "HI",
    text: "Pflegehilfskraft",
    token: "--q-hilfskraft",
    tint: "--q-hilfskraft-tint",
    textHue: "--q-hilfskraft-text",
  },
  betreuung: {
    label: "BE",
    text: "Betreuung §43b",
    token: "--q-betreuung",
    tint: "--q-betreuung-tint",
    textHue: "--q-betreuung-text",
  },
  hauswirtschaft: {
    label: "HW",
    text: "Hauswirtschaft",
    token: "--q-hauswirtschaft",
    tint: "--q-hauswirtschaft-tint",
    textHue: "--q-hauswirtschaft-text",
  },
  verwaltung: {
    label: "VW",
    text: "Verwaltung",
    token: "--q-verwaltung",
    tint: "--q-verwaltung-tint",
    textHue: "--q-verwaltung-text",
  },
} as const;

export function QPill({ qualification, size = "pill", className = "" }: QPillProps) {
  const config = QUALIFICATION_CONFIG[qualification];
  if (!config) return null;

  const baseClasses = "inline-flex items-center justify-center font-medium transition-colors";

  if (size === "dot") {
    return (
      <div
        className={`${baseClasses} w-[10px] h-[10px] rounded-full ${className}`}
        style={{ backgroundColor: `var(${config.token})`, boxShadow: "0 0 0 1px white" }}
        title={config.text}
        aria-label={config.label}
      />
    );
  }

  if (size === "full") {
    return (
      <span
        className={`${baseClasses} px-3 py-1 rounded-full text-sm ${className}`}
        style={{
          backgroundColor: `var(${config.tint})`,
          color: `var(${config.textHue})`,
        }}
      >
        <span className="font-bold mr-1">{config.label}:</span> {config.text}
      </span>
    );
  }

  // pill size (32x32px for tables)
  return (
    <span
      className={`${baseClasses} w-8 h-8 rounded-full ${className}`}
      style={{
        backgroundColor: `var(${config.tint})`,
        color: `var(${config.textHue})`,
      }}
      title={config.text}
      aria-label={config.label}
    >
      {config.label}
    </span>
  );
}

export function getQPillColor(qualification: string): string {
  const key = qualification as keyof typeof QUALIFICATION_CONFIG;
  return QUALIFICATION_CONFIG[key]?.token || "--q-verwaltung";
}

export function hasQualificationConflict(
  required?: "lg2" | "fachkraft" | "hilfskraft" | "betreuung" | "hauswirtschaft" | "verwaltung",
  provided?: "lg2" | "fachkraft" | "hilfskraft" | "betreuung" | "hauswirtschaft" | "verwaltung"
): boolean {
  if (!required || !provided) return false;
  return required !== provided;
}

export function QPillDisplay({
  requiredQualification,
  providedQualification,
  size = "md",
}: QPillDisplayProps) {
  if (!requiredQualification && !providedQualification) {
    return null;
  }

  const conflict = hasQualificationConflict(requiredQualification, providedQualification);
  const sizeClasses = size === "sm" ? "h-6 text-xs" : "h-8 text-sm";

  return (
    <div
      className={`inline-flex items-center gap-1 ${conflict ? "border-l-[4px] border-color-danger pl-1" : ""}`}
    >
      {requiredQualification && (
        <div className="relative group flex flex-col items-center gap-0.5">
          <QPill qualification={requiredQualification} size={size === "sm" ? "dot" : "pill"} />
          <span
            aria-hidden="true"
            className="text-[9px] font-medium leading-none"
            style={{ color: "var(--brand-slate)" }}
          >
            benötigt
          </span>
          <span className="sr-only">
            Erforderlich: {QUALIFICATION_CONFIG[requiredQualification]?.text}
          </span>
        </div>
      )}
      {providedQualification && (
        <div className="relative group flex flex-col items-center gap-0.5">
          <QPill qualification={providedQualification} size={size === "sm" ? "dot" : "pill"} />
          <span
            aria-hidden="true"
            className="text-[9px] font-medium leading-none"
            style={{ color: "var(--brand-slate)" }}
          >
            bereit
          </span>
          <span className="sr-only">
            Vorhanden: {QUALIFICATION_CONFIG[providedQualification]?.text}
          </span>
        </div>
      )}
      {conflict && (
        <div className="relative group">
          <button
            type="button"
            className="text-color-danger hover:text-color-danger/80 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full hover:bg-color-danger/10"
            aria-label="Qualifikationskonflikt anzeigen"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              role="img"
              aria-labelledby="alert-title"
            >
              <title id="alert-title">Warnung</title>
              <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
              <path d="M12 9v4" />
              <path d="M12 17h.01" />
            </svg>
          </button>
          <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 hidden group-hover:block w-48 p-2 bg-slate-900 text-white text-xs rounded shadow-lg z-50 pointer-events-none">
            <div className="font-semibold mb-1">Qualifikationskonflikt</div>
            <div>
              Erforderlich:{" "}
              <span className="font-medium">
                {QUALIFICATION_CONFIG[requiredQualification!]?.label} -{" "}
                {QUALIFICATION_CONFIG[requiredQualification!]?.text}
              </span>
            </div>
            <div>
              Vorhanden:{" "}
              <span className="font-medium">
                {QUALIFICATION_CONFIG[providedQualification!]?.label} -{" "}
                {QUALIFICATION_CONFIG[providedQualification!]?.text}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function SgbBadge({
  type,
  variant = "outline",
  size = "md",
  className = "",
}: SgbBadgeProps) {
  const isXi = type === "XI";
  const token = isXi ? "--lg-sgb11" : "--lg-sgb5";
  const sizeClasses = size === "sm" ? "text-xs px-1.5 py-0.5" : "text-sm px-2 py-1";

  if (variant === "outline") {
    return (
      <span
        className={`${sizeClasses} rounded-full font-medium border inline-flex items-center gap-1 ${className}`}
        style={{
          borderColor: `var(${token})`,
          color: `var(${token})`,
        }}
      >
        <span className="font-semibold">§</span>
        <span>SGB {type}</span>
      </span>
    );
  }

  return (
    <span
      className={`${sizeClasses} rounded-full font-medium inline-flex items-center gap-1 ${className}`}
      style={{
        backgroundColor: `var(${token}-tint, rgba(0,0,0,0.1))`,
        color: `var(${token})`,
      }}
    >
      <span className="font-semibold">§</span>
      <span>SGB {type}</span>
    </span>
  );
}
