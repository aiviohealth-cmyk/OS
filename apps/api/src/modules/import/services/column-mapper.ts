// Column name synonyms from Medifox, Connext Vivendi, and snap exports

export type PatientField =
  | "firstName"
  | "lastName"
  | "dateOfBirth"
  | "gender"
  | "phone"
  | "email"
  | "street"
  | "houseNumber"
  | "postalCode"
  | "city"
  | "pflegeGrad"
  | "versichertenNummer"
  | "notes";

export type StaffField =
  | "firstName"
  | "lastName"
  | "dateOfBirth"
  | "gender"
  | "phone"
  | "email"
  | "street"
  | "houseNumber"
  | "postalCode"
  | "city"
  | "employmentType"
  | "qualifications"
  | "startDate";

export const PATIENT_FIELD_SYNONYMS: Record<PatientField, string[]> = {
  firstName: [
    "vorname",
    "firstname",
    "first_name",
    "first name",
    "vornamen",
    "rufname",
  ],
  lastName: [
    "nachname",
    "lastname",
    "last_name",
    "last name",
    "familienname",
    "name",
    "familienname / nachname",
  ],
  dateOfBirth: [
    "geburtsdatum",
    "geburtstag",
    "geb. datum",
    "geb.datum",
    "date_of_birth",
    "dateofbirth",
    "dob",
    "gebdatum",
  ],
  gender: ["geschlecht", "gender", "sex", "anrede", "titel", "salutation"],
  phone: [
    "telefon",
    "telefonnummer",
    "tel",
    "tel.",
    "phone",
    "handy",
    "mobil",
    "mobilnummer",
    "festnetz",
    "phone_number",
  ],
  email: ["email", "e-mail", "e_mail", "mail", "emailadresse", "email address"],
  street: [
    "strasse",
    "straße",
    "street",
    "str.",
    "adresse",
    "strassenname",
    "straßenname",
  ],
  houseNumber: [
    "hausnummer",
    "haus-nr",
    "haus nr",
    "nr.",
    "house_number",
    "housenumber",
    "hnr",
  ],
  postalCode: [
    "plz",
    "postleitzahl",
    "postal_code",
    "postalcode",
    "zip",
    "zipcode",
  ],
  city: ["ort", "stadt", "city", "wohnort", "gemeinde", "ort / stadt"],
  pflegeGrad: ["pflegegrad", "pg", "pflege_grad", "pflegestufe", "care_level"],
  versichertenNummer: [
    "versichertennummer",
    "versicherten-nr",
    "kvnr",
    "krankenkassennummer",
    "insurance_number",
  ],
  notes: [
    "notizen",
    "hinweise",
    "bemerkungen",
    "anmerkungen",
    "notes",
    "kommentar",
  ],
};

export const STAFF_FIELD_SYNONYMS: Record<StaffField, string[]> = {
  firstName: ["vorname", "firstname", "first_name", "first name", "vornamen"],
  lastName: [
    "nachname",
    "lastname",
    "last_name",
    "last name",
    "familienname",
    "name",
  ],
  dateOfBirth: [
    "geburtsdatum",
    "geburtstag",
    "geb. datum",
    "geb.datum",
    "date_of_birth",
    "dateofbirth",
    "dob",
  ],
  gender: ["geschlecht", "gender", "sex", "anrede"],
  phone: ["telefon", "telefonnummer", "tel", "tel.", "phone", "handy", "mobil"],
  email: ["email", "e-mail", "e_mail", "mail"],
  street: ["strasse", "straße", "street", "str.", "adresse"],
  houseNumber: ["hausnummer", "haus-nr", "haus nr", "nr.", "house_number"],
  postalCode: ["plz", "postleitzahl", "postal_code", "zip"],
  city: ["ort", "stadt", "city", "wohnort"],
  employmentType: [
    "beschaeftigungsart",
    "beschäftigungsart",
    "anstellungsart",
    "employment_type",
    "vertrag",
    "arbeitsverhaeltnis",
    "arbeitsverhältnis",
  ],
  qualifications: [
    "qualifikation",
    "qualifikationen",
    "qualifications",
    "ausbildung",
    "berufsbezeichnung",
    "funktion",
  ],
  startDate: [
    "eintrittsdatum",
    "start_date",
    "startdate",
    "beschaeftigungsbeginn",
    "beschäftigungsbeginn",
    "arbeitsbeginn",
    "beginn",
  ],
};

function normalise(header: string): string {
  return header.trim().toLowerCase();
}

function buildReverseMap<F extends string>(
  synonyms: Record<F, string[]>,
): Map<string, F> {
  const map = new Map<string, F>();
  for (const [field, variants] of Object.entries(synonyms) as [F, string[]][]) {
    for (const v of variants) {
      map.set(normalise(v), field);
    }
  }
  return map;
}

const PATIENT_REVERSE = buildReverseMap(PATIENT_FIELD_SYNONYMS);
const STAFF_REVERSE = buildReverseMap(STAFF_FIELD_SYNONYMS);

export function autoMapColumns(
  headers: string[],
): Record<string, PatientField> {
  const mapping: Record<string, PatientField> = {};
  for (const h of headers) {
    const field = PATIENT_REVERSE.get(normalise(h));
    if (field) mapping[h] = field;
  }
  return mapping;
}

export function autoMapStaffColumns(
  headers: string[],
): Record<string, StaffField> {
  const mapping: Record<string, StaffField> = {};
  for (const h of headers) {
    const field = STAFF_REVERSE.get(normalise(h));
    if (field) mapping[h] = field;
  }
  return mapping;
}

// Apply a column mapping to a raw row — returns { targetField: value }
export function applyMapping(
  rawRow: Record<string, string>,
  mapping: Record<string, string>,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [sourceHeader, targetField] of Object.entries(mapping)) {
    const val = rawRow[sourceHeader];
    if (val !== undefined) out[targetField] = val;
  }
  return out;
}

export function applyStaffMapping(
  rawRow: Record<string, string>,
  mapping: Record<string, string>,
): Record<string, string> {
  return applyMapping(rawRow, mapping);
}

const PATIENT_REQUIRED: PatientField[] = [
  "firstName",
  "lastName",
  "dateOfBirth",
];

const STAFF_REQUIRED: StaffField[] = ["firstName", "lastName"];

export function validateMappedRow(
  mapped: Record<string, string>,
): string | null {
  for (const field of PATIENT_REQUIRED) {
    if (!mapped[field]?.trim()) return `Pflichtfeld fehlt: ${field}`;
  }
  return null;
}

export function validateMappedStaffRow(
  mapped: Record<string, string>,
): string | null {
  for (const field of STAFF_REQUIRED) {
    if (!mapped[field]?.trim()) return `Pflichtfeld fehlt: ${field}`;
  }
  return null;
}
