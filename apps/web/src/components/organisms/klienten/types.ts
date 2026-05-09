export type IntakeMethod =
  | "manuell"
  | "nfc"
  | "verordnung_qr"
  | "medikationsplan_qr";

export interface Medikament {
  name: string;
  staerke?: string;
  darreichungsform?: string;
  dosierungMorgens?: string;
  dosierungMittags?: string;
  dosierungAbends?: string;
  dosierungNachts?: string;
  einnahmehinweis?: string;
}

export interface KlientIntakeDaten {
  // Stammdaten — aus NFC (eGK) oder manuell
  vorname?: string;
  nachname?: string;
  geburtsdatum?: string;
  versichertenNummer?: string;
  krankenkasse?: string;
  strasse?: string;
  hausnummer?: string;
  plz?: string;
  ort?: string;

  // Aus Verordnung QR (Muster 10 / 13 / 16)
  icdDiagnosen?: string[];
  verordneteLeistungen?: string[];
  verordnungVon?: string;
  verordnungBis?: string;
  arzt?: string;
  praxis?: string;

  // Aus Medikationsplan QR (AMTS-Standard)
  medikamente?: Medikament[];
}
