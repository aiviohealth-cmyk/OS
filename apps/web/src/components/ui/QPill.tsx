interface QPillProps {
  qualification: "lg2" | "fachkraft" | "hilfskraft" | "betreuung" | "hauswirtschaft" | "verwaltung";
  size?: "dot" | "pill" | "full";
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
        style={{ backgroundColor: `var(${config.token})` }}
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
