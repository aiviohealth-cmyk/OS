/**
 * SAPV Leistungskatalog — §37b SGB V
 *
 * Spezialisierte ambulante Palliativversorgung (SAPV).
 * Abrechnung über KV (Kassenärztliche Vereinigung), billing_track = 'sgb_v_sapv'.
 * KEIN SGB XI LK. bundesland = 'BUNDESWEIT'.
 *
 * Quellen: §37b SGB V, GKV-Spitzenverband SAPV-Rahmenempfehlungen.
 */

export interface LeistungskomplexSeed {
  bundesland: string;
  lkNumber: string;
  name: string;
  description?: string;
  sgbType: "XI" | "V";
  basePriceCents: number;
  timeMinutes: number;
  pricingModel?: "fixed" | "per_minute";
}

export const sapvLeistungskatalog: LeistungskomplexSeed[] = [
  {
    bundesland: "BUNDESWEIT",
    lkNumber: "SAPV-01",
    name: "SAPV-Koordination und Beratung",
    description:
      "Initiale SAPV-Aufnahme, Bedarfserhebung, Behandlungsplanung, Koordination. §37b SGB V.",
    sgbType: "V",
    basePriceCents: 9500,
    timeMinutes: 60,
  },
  {
    bundesland: "BUNDESWEIT",
    lkNumber: "SAPV-02",
    name: "SAPV-Schmerztherapie (palliativärztlich)",
    description: "Opioidtherapie-Anpassung, Schmerzpumpen, Koanalgetika. §37b SGB V.",
    sgbType: "V",
    basePriceCents: 12000,
    timeMinutes: 60,
  },
  {
    bundesland: "BUNDESWEIT",
    lkNumber: "SAPV-03",
    name: "SAPV-Symptomkontrolle",
    description: "Dyspnoe, Übelkeit, Angst, terminale Rasselatmung. §37b SGB V.",
    sgbType: "V",
    basePriceCents: 8500,
    timeMinutes: 45,
  },
  {
    bundesland: "BUNDESWEIT",
    lkNumber: "SAPV-04",
    name: "SAPV-Pflegeleistung (ergänzend zu SGB XI)",
    description:
      "Spezialisierte palliative Pflege durch SAPV-Team ergänzend zu SGB XI-LKs. §37b SGB V.",
    sgbType: "V",
    basePriceCents: 120,
    timeMinutes: 0,
    pricingModel: "per_minute",
  },
  {
    bundesland: "BUNDESWEIT",
    lkNumber: "SAPV-05",
    name: "SAPV-Krisenintervention",
    description: "Ungeplanter Notfalleinsatz bei palliativer Krise (24/7). §37b SGB V.",
    sgbType: "V",
    basePriceCents: 18000,
    timeMinutes: 90,
  },
  {
    bundesland: "BUNDESWEIT",
    lkNumber: "SAPV-06",
    name: "SAPV-Angehörigenbegleitung",
    description: "Psychosoziale Begleitung pflegender Angehöriger, Trauerbegleitung. §37b SGB V.",
    sgbType: "V",
    basePriceCents: 6500,
    timeMinutes: 60,
  },
  {
    bundesland: "BUNDESWEIT",
    lkNumber: "SAPV-07",
    name: "SAPV-Nachtwache (Sterbephase)",
    description: "Nächtliche palliative Begleitung in der Sterbephase. §37b SGB V.",
    sgbType: "V",
    basePriceCents: 92,
    timeMinutes: 0,
    pricingModel: "per_minute",
  },
];
