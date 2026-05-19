/**
 * Außerklinische Intensivpflege (AKI) — Leistungskatalog
 *
 * Rechtsgrundlage: §37c SGB V (eingeführt durch GKV-IPReG 2022)
 * Vertragsgrundlage: §132l SGB V — Rahmenvereinbarungen je Krankenkasse
 *
 * AKI ist KEIN SGB XI Leistungskomplex. Abrechnung läuft über:
 * - billing_track = 'sgb_v_aki'
 * - Separate §132l-Verträge je Krankenkasse (aki_vertraege-Tabelle)
 * - Zahler: Krankenkasse (GKV), NICHT Pflegekasse
 *
 * Die Leistungsarten sind bundeseinheitlich (keine Bundesland-Unterschiede).
 * Preise variieren je GKV-Vertrag. Hier: bundesweite Referenzwerte (Richtpreise 2026).
 *
 * bundesland = 'BUNDESWEIT' (kein Bundesland-Spezifika bei AKI)
 *
 * Quellen:
 * - §37c SGB V: https://www.sozialgesetzbuch-sgb.de/sgbv/37c.html
 * - GKV-Spitzenverband AKI: https://www.gkv-spitzenverband.de/krankenversicherung/ambulante_leistungen/ausserklinische_intensivpflege/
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

export const akiLeistungskatalog: LeistungskomplexSeed[] = [
  // ─── Beatmungsmanagement ─────────────────────────────────────────────
  {
    bundesland: "BUNDESWEIT",
    lkNumber: "AKI-01",
    name: "Beatmungsmanagement invasiv (Tracheostoma)",
    description:
      "Pflege und Überwachung bei invasiver maschineller Beatmung über Tracheostoma. " +
      "Umfasst: Beatmungsgerät-Management, Trachealkanülen-Kontrolle, Atemwegsmonitoring. §37c SGB V.",
    sgbType: "V",
    basePriceCents: 8500, // ~€85/h Richtpreis; tatsächlich per §132l-Vertrag
    timeMinutes: 60,
    pricingModel: "per_minute",
  },
  {
    bundesland: "BUNDESWEIT",
    lkNumber: "AKI-02",
    name: "Beatmungsmanagement nicht-invasiv (NIV/CPAP/BiPAP)",
    description:
      "Pflege und Überwachung bei nicht-invasiver Beatmung (NIV, CPAP, BiPAP). " +
      "Umfasst: Maskenanpassung, Druckeinstellung, Monitoring. §37c SGB V.",
    sgbType: "V",
    basePriceCents: 6500, // ~€65/h Richtpreis
    timeMinutes: 60,
    pricingModel: "per_minute",
  },

  // ─── Tracheostoma & Atemwegsmanagement ───────────────────────────────
  {
    bundesland: "BUNDESWEIT",
    lkNumber: "AKI-03",
    name: "Tracheostomapflege und -wechsel",
    description:
      "Pflege der Tracheostomie: Reinigung, Verbandswechsel, Kanülenwechsel, " +
      "Inspektion der Stomaumgebung, Inhalationstherapie. §37c SGB V.",
    sgbType: "V",
    basePriceCents: 5200, // ~€52 pro Einsatz
    timeMinutes: 45,
  },
  {
    bundesland: "BUNDESWEIT",
    lkNumber: "AKI-04",
    name: "Sekretmanagement / Absaugung",
    description:
      "Endotracheales oder oropharyngeales Absaugen von Sekret. " +
      "Sicherstellung freier Atemwege. §37c SGB V.",
    sgbType: "V",
    basePriceCents: 2800, // ~€28 pro Einsatz
    timeMinutes: 20,
  },

  // ─── Monitoring & Überwachung ─────────────────────────────────────────
  {
    bundesland: "BUNDESWEIT",
    lkNumber: "AKI-05",
    name: "Monitoring-intensive Überwachung",
    description:
      "Kontinuierliche oder intervallbasierte Vitalzeichenüberwachung bei AKI-Patienten: " +
      "SpO2, Herzfrequenz, Atemfrequenz, Blutdruck, Beatmungsparameter. §37c SGB V.",
    sgbType: "V",
    basePriceCents: 7200, // ~€72/h Richtpreis
    timeMinutes: 60,
    pricingModel: "per_minute",
  },

  // ─── Spezielle Pflege ─────────────────────────────────────────────────
  {
    bundesland: "BUNDESWEIT",
    lkNumber: "AKI-06",
    name: "Medikamentenmanagement im AKI-Kontext",
    description:
      "Vorbereitung, Gabe und Dokumentation von AKI-spezifischen Medikamenten " +
      "(inhalativ, i.v.-Pumpen, subkutan, ggf. Betäubungsmittel). §37c SGB V.",
    sgbType: "V",
    basePriceCents: 3200, // ~€32 pro Einsatz
    timeMinutes: 25,
  },
  {
    bundesland: "BUNDESWEIT",
    lkNumber: "AKI-07",
    name: "Notfallintervention / Notfallbereitschaft AKI",
    description:
      "Sofortintervention bei akuter respiratorischer Verschlechterung, Beatmungsalarm " +
      "oder AKI-spezifischem Notfall. §37c SGB V.",
    sgbType: "V",
    basePriceCents: 15000, // ~€150 Notfalleinsatz
    timeMinutes: 60,
  },
  {
    bundesland: "BUNDESWEIT",
    lkNumber: "AKI-08",
    name: "Grundpflege im AKI-Kontext",
    description:
      "Allgemeine Grundpflege (Körperpflege, Lagerung, Mobilisation) bei AKI-Patienten. " +
      "Parallel zu SGB XI-Leistungen, aber unter AKI-Zulassung und erhöhtem Qualifikationserfordernis. " +
      "Wird ergänzend zu AKI-spezifischen Leistungen erbracht.",
    sgbType: "V",
    basePriceCents: 4800, // ~€48 pro Einsatz
    timeMinutes: 45,
  },
];
