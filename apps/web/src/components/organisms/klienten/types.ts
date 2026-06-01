export type IntakeMethod = "manuell" | "nfc" | "verordnung_qr" | "medikationsplan_qr";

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
  pflegeGrad?: "pg0" | "pg1" | "pg2" | "pg3" | "pg4" | "pg5";
  kostentraegerId?: string;
  versichertenNummer?: string;
  krankenkasse?: string;
  strasse?: string;
  hausnummer?: string;
  plz?: string;
  ort?: string;
  salutation?: "herr" | "frau" | "divers" | "keine_angabe" | "";
  gender?: "male" | "female" | "other" | "";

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
