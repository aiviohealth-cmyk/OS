// @ts-nocheck
import PdfPrinter from "pdfmake";
import type { Content, TDocumentDefinitions } from "pdfmake/interfaces.js";
import { db } from "@aivio/db";
import { tenants, tenantConfig, patients } from "@aivio/db";
import { eq, and } from "@aivio/db";

const fonts = {
  Roboto: {
    normal: "node_modules/pdfmake/build/vfs_fonts.js",
    bold: "node_modules/pdfmake/build/vfs_fonts.js",
    italics: "node_modules/pdfmake/build/vfs_fonts.js",
    bolditalics: "node_modules/pdfmake/build/vfs_fonts.js",
  },
};

const printer = new PdfPrinter(fonts);

export type TenantBranding = {
  pflegedienst_name: string;
  pflegedienst_adresse: string;
  datenschutzbeauftragter: string;
  datenschutzbeauftragter_email: string;
};

export type PatientInfo = {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  adresse: string;
};

const AIVIO_DEFAULTS: TenantBranding = {
  pflegedienst_name: "AIvio Pflegedienst GmbH",
  pflegedienst_adresse: "[Adresse — bitte in Tenant-Konfiguration hinterlegen]",
  datenschutzbeauftragter: "[TODO: Datenschutzbeauftragter konfigurieren]",
  datenschutzbeauftragter_email: "datenschutz@aivio.de",
};

const LEGAL_REVIEW_NOTE: Content = {
  text: "⚠ TODO: Legal-Review erforderlich — dieser Text ist ein interner Entwurf und darf erst nach rechtlicher Prüfung durch den CTO/Datenschutzbeauftragten in Produktion eingesetzt werden.",
  style: "legalReview",
  margin: [0, 8, 0, 8],
};

function signatureBlock(
  label = "Unterschrift Patient / Gesetzlicher Betreuer",
): Content[] {
  return [
    { text: " ", margin: [0, 16, 0, 0] },
    { text: label, margin: [0, 0, 0, 4] },
    { canvas: [{ type: "line", x1: 0, y1: 0, x2: 250, y2: 0, lineWidth: 1 }] },
    {
      text: "Name (Druckschrift): _________________________________",
      margin: [0, 6, 0, 0],
    },
    {
      text: "Datum / Ort: _________________________________",
      margin: [0, 6, 0, 0],
    },
  ];
}

function annexHeader(
  title: string,
  subtitle: string,
  branding: TenantBranding,
): Content[] {
  return [
    { text: title, style: "annexTitle" },
    { text: subtitle, style: "annexSubtitle" },
    {
      canvas: [{ type: "line", x1: 0, y1: 0, x2: 515, y2: 0, lineWidth: 0.5 }],
      margin: [0, 4, 0, 10],
    },
    { text: branding.pflegedienst_name, style: "providerName" },
    { text: branding.pflegedienst_adresse, style: "providerAddress" },
  ];
}

export class AnnexPdfService {
  constructor(private tenantId: string) {}

  async getTenantBranding(): Promise<TenantBranding> {
    const [tenant] = await db
      .select()
      .from(tenants)
      .where(eq(tenants.id, this.tenantId));
    const [config] = await db
      .select()
      .from(tenantConfig)
      .where(eq(tenantConfig.tenantId, this.tenantId));

    if (!tenant) return AIVIO_DEFAULTS;

    const adresse =
      config?.strasseHausnummer && config?.plzOrt
        ? `${config.strasseHausnummer}, ${config.plzOrt}`
        : AIVIO_DEFAULTS.pflegedienst_adresse;

    return {
      pflegedienst_name: tenant.name,
      pflegedienst_adresse: adresse,
      datenschutzbeauftragter:
        config?.datenschutzbeauftragterName ??
        AIVIO_DEFAULTS.datenschutzbeauftragter,
      datenschutzbeauftragter_email:
        config?.datenschutzbeauftragterEmail ??
        AIVIO_DEFAULTS.datenschutzbeauftragter_email,
    };
  }

  async getPatientInfo(patientId: string): Promise<PatientInfo | null> {
    const [patient] = await db
      .select()
      .from(patients)
      .where(
        and(eq(patients.id, patientId), eq(patients.tenantId, this.tenantId)),
      );

    if (!patient) return null;

    return {
      firstName: patient.firstName,
      lastName: patient.lastName,
      dateOfBirth: patient.dateOfBirth,
      adresse: `${patient.street} ${patient.houseNumber}, ${patient.postalCode} ${patient.city}`,
    };
  }

  buildAnnexAContent(
    branding: TenantBranding,
    patient: PatientInfo,
  ): Content[] {
    const patientLine = `${patient.firstName} ${patient.lastName}, geb. ${patient.dateOfBirth}, wohnhaft ${patient.adresse}`;
    return [
      ...annexHeader(
        "Anhang A",
        "Einwilligung zur Sprachdokumentation",
        branding,
      ),
      LEGAL_REVIEW_NOTE,
      { text: "Einwilligungserklärung", style: "sectionHeader" },
      {
        text: `Ich, ${patientLine}, erteile hiermit meine ausdrückliche Einwilligung gemäß Art. 9 Abs. 2 lit. a DSGVO zur Erhebung und automatisierten Verarbeitung von Sprachinhalten im Rahmen meiner häuslichen Pflege durch den Pflegedienst ${branding.pflegedienst_name}.`,
        margin: [0, 0, 0, 8],
      },
      { text: "Zweck der Verarbeitung", style: "sectionHeader" },
      {
        ul: [
          "Automatisierte Erstellung von Pflegeberichten und Leistungsnachweisen (§ 115 SGB XI)",
          "Ressourcenschonende Verlaufsdokumentation durch mündliche Sprachnotizen der Pflegekräfte",
          "Qualitätssicherung der erbrachten Pflegeleistungen",
        ],
        margin: [0, 0, 0, 8],
      },
      { text: "Art der verarbeiteten Daten", style: "sectionHeader" },
      {
        ul: [
          "Mündliche Berichte der Pflegekräfte über erbrachte Leistungen",
          "Sprachnotizen zum gesundheitlichen Zustand und Pflegebedarf",
          "Pflegebezogene Kommunikation im Rahmen der Pflegemaßnahmen",
        ],
        margin: [0, 0, 0, 8],
      },
      { text: "Empfänger", style: "sectionHeader" },
      {
        text: `Sprachdaten werden ausschließlich innerhalb von ${branding.pflegedienst_name} und dem eingesetzten AIvio-System verarbeitet. Eine Weitergabe erfolgt nur an:`,
        margin: [0, 0, 0, 4],
      },
      {
        ul: [
          "Berechtigte Mitarbeiter des Pflegedienstes (nur im Rahmen ihrer Tätigkeit)",
          "Zuständige Kranken- und Pflegekassen im Rahmen der gesetzlichen Abrechnung (§ 302 SGB V, § 105 SGB XI)",
          "Zuständige Aufsichtsbehörden bei gesetzlicher Verpflichtung",
        ],
        margin: [0, 0, 0, 8],
      },
      { text: "Speicherdauer", style: "sectionHeader" },
      {
        text: "Rohe Sprachdaten werden unmittelbar nach der automatisierten Verarbeitung gelöscht. Daraus erzeugte Dokumentationsdaten werden für die Dauer des Pflegeverhältnisses zuzüglich der gesetzlichen Aufbewahrungsfristen von 10 Jahren gespeichert.",
        margin: [0, 0, 0, 8],
      },
      { text: "Freiwilligkeit und Widerruf", style: "sectionHeader" },
      {
        text: "Diese Einwilligung ist freiwillig. Eine Verweigerung oder ein späterer Widerruf hat keinerlei Auswirkungen auf die Qualität oder den Umfang der Pflegeleistungen. Der Widerruf kann jederzeit formlos schriftlich gegenüber dem Pflegedienst oder dem Datenschutzbeauftragten erklärt werden.",
        margin: [0, 0, 0, 4],
      },
      {
        text: `Datenschutzbeauftragter: ${branding.datenschutzbeauftragter}, E-Mail: ${branding.datenschutzbeauftragter_email}`,
        italics: true,
        margin: [0, 0, 0, 8],
      },
      ...signatureBlock(),
    ];
  }

  buildAnnexBContent(
    branding: TenantBranding,
    patient: PatientInfo,
  ): Content[] {
    const patientLine = `${patient.firstName} ${patient.lastName}, geb. ${patient.dateOfBirth}, wohnhaft ${patient.adresse}`;
    return [
      ...annexHeader(
        "Anhang B",
        "Einwilligung zur Fotodokumentation (Wundfotos)",
        branding,
      ),
      LEGAL_REVIEW_NOTE,
      { text: "Einwilligungserklärung", style: "sectionHeader" },
      {
        text: `Ich, ${patientLine}, erteile hiermit meine ausdrückliche Einwilligung gemäß Art. 9 Abs. 2 lit. a DSGVO zur Anfertigung und Verarbeitung von Fotografien meiner Wunden und wundbezogenen Körperregionen durch ${branding.pflegedienst_name}.`,
        margin: [0, 0, 0, 8],
      },
      { text: "Zweck der Verarbeitung", style: "sectionHeader" },
      {
        ul: [
          "Fotodokumentation von Wunden zur medizinischen Verlaufskontrolle",
          "Therapieplanung und Kommunikation mit behandelnden Ärzten",
          "Nachweis der Pflegequalität und Wundversorgung (§ 113 SGB XI)",
          "Abrechnungszwecke gegenüber Kranken- und Pflegekassen",
        ],
        margin: [0, 0, 0, 8],
      },
      { text: "Art der verarbeiteten Daten", style: "sectionHeader" },
      {
        ul: [
          "Fotografien von Wunden und wundbezogenen Körperregionen",
          "Metadaten (Datum, Uhrzeit, Aufnahmeort)",
          "Zuordnung zu Wunddokumentationsprotokollen",
        ],
        margin: [0, 0, 0, 8],
      },
      { text: "Zugriffsberechtigte", style: "sectionHeader" },
      {
        text: "Aufnahmen sind ausschließlich zugänglich für:",
        margin: [0, 0, 0, 4],
      },
      {
        ul: [
          "Berechtigte Pflegefachkräfte des Pflegedienstes",
          "Behandelnde Ärzte und medizinisches Fachpersonal (nach ausdrücklicher Freigabe)",
          "Aufsichtsbehörden bei gesetzlicher Verpflichtung",
        ],
        margin: [0, 0, 0, 8],
      },
      { text: "Speicherdauer", style: "sectionHeader" },
      {
        text: "Wundfotos werden für die Dauer des Pflegeverhältnisses zuzüglich der gesetzlichen Aufbewahrungsfristen (10 Jahre) gespeichert. Danach werden sie vollständig und unwiederbringlich gelöscht.",
        margin: [0, 0, 0, 8],
      },
      { text: "Freiwilligkeit und Widerruf", style: "sectionHeader" },
      {
        text: "Diese Einwilligung ist freiwillig. Eine Verweigerung hat keinen Einfluss auf die Qualität der Pflegeleistungen. Der Widerruf kann jederzeit schriftlich erklärt werden.",
        margin: [0, 0, 0, 4],
      },
      {
        text: `Datenschutzbeauftragter: ${branding.datenschutzbeauftragter}, E-Mail: ${branding.datenschutzbeauftragter_email}`,
        italics: true,
        margin: [0, 0, 0, 8],
      },
      ...signatureBlock(),
    ];
  }

  buildAnnexCContent(
    branding: TenantBranding,
    patient: PatientInfo,
  ): Content[] {
    const patientLine = `${patient.firstName} ${patient.lastName}, geb. ${patient.dateOfBirth}, wohnhaft ${patient.adresse}`;
    return [
      ...annexHeader(
        "Anhang C",
        "Einwilligung zur KI-gestützten Datenverarbeitung",
        branding,
      ),
      LEGAL_REVIEW_NOTE,
      { text: "Einwilligungserklärung", style: "sectionHeader" },
      {
        text: `Ich, ${patientLine}, erteile hiermit meine ausdrückliche Einwilligung gemäß Art. 9 Abs. 2 lit. a DSGVO zur Verarbeitung meiner personenbezogenen Gesundheitsdaten durch KI-gestützte Systeme (AIvio-Plattform) von ${branding.pflegedienst_name}.`,
        margin: [0, 0, 0, 8],
      },
      { text: "Welche KI-Verarbeitung findet statt?", style: "sectionHeader" },
      {
        ul: [
          "Automatische Analyse von Sprachnotizen zur Erstellung von Pflegedokumentation",
          "KI-gestützte Risikoeinschätzung und Pflegebedarfsermittlung (Unterstützungsfunktion)",
          "Automatische Erkennung von Anomalien in Vitalwertverläufen",
          "Optimierungsvorschläge für Pflegepläne auf Basis historischer Daten",
        ],
        margin: [0, 0, 0, 8],
      },
      {
        text: "Rechtsgrundlage und Ihre Rechte (Art. 22 DSGVO)",
        style: "sectionHeader",
      },
      {
        text: "KI-generierte Ergebnisse dienen ausschließlich als Entscheidungsunterstützung für qualifiziertes Pflegepersonal. Keine abschließende Entscheidung über Ihre Pflege oder Ihr Wohlbefinden wird ausschließlich auf Basis automatisierter Verarbeitung getroffen.",
        margin: [0, 0, 0, 4],
      },
      {
        text: "Gemäß Art. 22 Abs. 3 DSGVO haben Sie das Recht:",
        margin: [0, 4, 0, 4],
      },
      {
        ul: [
          "Ihren Standpunkt darzulegen",
          "Eine menschliche Überprüfung jeder KI-gestützten Empfehlung zu verlangen",
          "Die KI-Unterstützungsfunktion jederzeit zu deaktivieren",
        ],
        margin: [0, 0, 0, 8],
      },
      { text: "Datenkategorien", style: "sectionHeader" },
      {
        ul: [
          "Pflegedokumentationen und Leistungsnachweise",
          "Vitalwerte und Gesundheitsparameter",
          "SIS-Assessments und Pflegepläne",
          "Wunddokumentationen",
        ],
        margin: [0, 0, 0, 8],
      },
      { text: "Datenübermittlung", style: "sectionHeader" },
      {
        text: "Die Verarbeitung erfolgt ausschließlich auf Servern innerhalb der Europäischen Union. Es findet keine Übermittlung in Drittländer statt.",
        margin: [0, 0, 0, 8],
      },
      { text: "Freiwilligkeit und Widerruf", style: "sectionHeader" },
      {
        text: "Diese Einwilligung ist freiwillig. Ohne KI-Unterstützung kann der Pflegedienst manche automatisierte Dokumentationsfunktionen nicht anbieten, dies hat jedoch keinen Einfluss auf die Grundpflegeleistungen. Der Widerruf kann jederzeit schriftlich erklärt werden.",
        margin: [0, 0, 0, 4],
      },
      {
        text: `Datenschutzbeauftragter: ${branding.datenschutzbeauftragter}, E-Mail: ${branding.datenschutzbeauftragter_email}`,
        italics: true,
        margin: [0, 0, 0, 8],
      },
      ...signatureBlock(),
    ];
  }

  buildAnnexDContent(
    branding: TenantBranding,
    patient: PatientInfo,
  ): Content[] {
    const patientLine = `${patient.firstName} ${patient.lastName}, geb. ${patient.dateOfBirth}`;
    return [
      ...annexHeader(
        "Anhang D",
        "Datenschutzerklärung (Art. 13 / 14 DSGVO, Auftragsverarbeitung Art. 28 DSGVO)",
        branding,
      ),
      LEGAL_REVIEW_NOTE,
      { text: "Verantwortlicher (Art. 4 Nr. 7 DSGVO)", style: "sectionHeader" },
      {
        text: `${branding.pflegedienst_name}\n${branding.pflegedienst_adresse}`,
        margin: [0, 0, 0, 8],
      },
      {
        text: "Datenschutzbeauftragter (Art. 37 DSGVO)",
        style: "sectionHeader",
      },
      {
        text: `Name: ${branding.datenschutzbeauftragter}\nE-Mail: ${branding.datenschutzbeauftragter_email}`,
        margin: [0, 0, 0, 8],
      },
      { text: "Betroffene Person", style: "sectionHeader" },
      { text: patientLine, margin: [0, 0, 0, 8] },
      { text: "Verarbeitete Datenkategorien", style: "sectionHeader" },
      {
        ul: [
          "Stammdaten: Name, Adresse, Geburtsdatum, Kontaktdaten",
          "Versicherungsdaten: Krankenversicherungsnummer, Pflegegrad, Kostenträger",
          "Gesundheitsdaten (besondere Kategorie gem. Art. 9 DSGVO): Diagnosen, Vitalwerte, Pflegedokumentationen, Wundfotos, Sprachnotizen",
          "Abrechnungsdaten: Leistungsnachweise, Rechnungen",
        ],
        margin: [0, 0, 0, 8],
      },
      { text: "Zwecke und Rechtsgrundlagen", style: "sectionHeader" },
      {
        table: {
          headerRows: 1,
          widths: ["*", "*"],
          body: [
            [
              { text: "Zweck", bold: true },
              { text: "Rechtsgrundlage", bold: true },
            ],
            [
              "Durchführung des Pflegevertrags",
              "Art. 9 Abs. 2 lit. h DSGVO, § 35 SGB I",
            ],
            [
              "Abrechnung mit Kranken-/Pflegekassen",
              "Art. 6 Abs. 1 lit. c DSGVO, § 302 SGB V",
            ],
            [
              "Qualitätssicherung und Dokumentation",
              "Art. 6 Abs. 1 lit. c DSGVO, § 113 SGB XI",
            ],
            [
              "Sprachdokumentation (Anhang A)",
              "Art. 9 Abs. 2 lit. a DSGVO (Einwilligung)",
            ],
            [
              "Fotodokumentation (Anhang B)",
              "Art. 9 Abs. 2 lit. a DSGVO (Einwilligung)",
            ],
            [
              "KI-gestützte Verarbeitung (Anhang C)",
              "Art. 9 Abs. 2 lit. a DSGVO (Einwilligung)",
            ],
          ],
        },
        margin: [0, 0, 0, 8],
      },
      { text: "Empfänger und Auftragsverarbeiter", style: "sectionHeader" },
      {
        ul: [
          "Kranken- und Pflegekassen (gesetzliche Abrechnung)",
          "Medizinischer Dienst der Krankenkassen (MDK) bei Prüfungen",
          "AIvio Health GmbH als Auftragsverarbeiter gem. Art. 28 DSGVO (Softwareplattform)",
          "IT-Dienstleister (Hosting, Backup) innerhalb der EU",
          "Aufsichtsbehörden bei gesetzlicher Verpflichtung",
        ],
        margin: [0, 0, 0, 8],
      },
      { text: "Auftragsverarbeitung (Art. 28 DSGVO)", style: "sectionHeader" },
      {
        text: "Die AIvio Health GmbH verarbeitet personenbezogene Daten im Auftrag des Pflegedienstes auf Basis eines Auftragsverarbeitungsvertrags (AVV) gemäß Art. 28 DSGVO. Der AVV ist auf Anfrage erhältlich. Alle Verarbeitungen erfolgen ausschließlich auf Servern innerhalb der EU.",
        margin: [0, 0, 0, 8],
      },
      { text: "Speicherdauer", style: "sectionHeader" },
      {
        text: "Personenbezogene Daten werden nach Beendigung des Pflegeverhältnisses für die gesetzlich vorgeschriebenen Aufbewahrungsfristen (in der Regel 10 Jahre) gespeichert und danach gelöscht.",
        margin: [0, 0, 0, 8],
      },
      { text: "Ihre Rechte (Art. 15–22 DSGVO)", style: "sectionHeader" },
      {
        ul: [
          "Auskunftsrecht (Art. 15): Welche Daten werden verarbeitet?",
          "Berichtigungsrecht (Art. 16): Korrektur unrichtiger Daten",
          "Löschungsrecht (Art. 17): Löschung nicht mehr benötigter Daten",
          "Einschränkungsrecht (Art. 18): Einschränkung der Verarbeitung",
          "Datenübertragbarkeit (Art. 20): Daten in maschinenlesbarem Format",
          "Widerspruchsrecht (Art. 21): Widerspruch gegen bestimmte Verarbeitungen",
          "Beschwerderecht (Art. 77): Beschwerde bei der zuständigen Aufsichtsbehörde",
        ],
        margin: [0, 0, 0, 8],
      },
      { text: "Zuständige Aufsichtsbehörde", style: "sectionHeader" },
      {
        text: "[TODO: Legal-Review — zuständige Datenschutzaufsichtsbehörde je nach Bundesland eintragen, z. B. LDI NRW für Nordrhein-Westfalen]",
        italics: true,
        margin: [0, 0, 0, 12],
      },
      { text: "Kenntnisnahme", style: "sectionHeader" },
      {
        text: `Ich, ${patientLine}, bestätige die Kenntnisnahme dieser Datenschutzerklärung.`,
        margin: [0, 0, 0, 8],
      },
      ...signatureBlock("Unterschrift zur Kenntnisnahme"),
    ];
  }

  buildAllAnnexesContent(
    branding: TenantBranding,
    patient: PatientInfo,
  ): Content[] {
    return [
      ...this.buildAnnexAContent(branding, patient),
      { text: "", pageBreak: "before" },
      ...this.buildAnnexBContent(branding, patient),
      { text: "", pageBreak: "before" },
      ...this.buildAnnexCContent(branding, patient),
      { text: "", pageBreak: "before" },
      ...this.buildAnnexDContent(branding, patient),
    ];
  }

  async generateAnnexesPdf(patientId: string): Promise<Buffer> {
    const [branding, patientInfo] = await Promise.all([
      this.getTenantBranding(),
      this.getPatientInfo(patientId),
    ]);

    const patient = patientInfo ?? {
      firstName: "[Vorname]",
      lastName: "[Nachname]",
      dateOfBirth: "[Geburtsdatum]",
      adresse: "[Adresse]",
    };

    const docDef: TDocumentDefinitions = {
      content: this.buildAllAnnexesContent(branding, patient),
      styles: annexDocStyles(),
      defaultStyle: { font: "Roboto", fontSize: 10 },
    };

    return this.toPdfBuffer(docDef);
  }

  protected toPdfBuffer(docDef: TDocumentDefinitions): Promise<Buffer> {
    return pdfToBuffer(docDef);
  }
}

export function annexDocStyles() {
  return {
    annexTitle: {
      fontSize: 16,
      bold: true,
      margin: [0, 0, 0, 2],
      alignment: "center",
    },
    annexSubtitle: {
      fontSize: 12,
      italics: true,
      margin: [0, 0, 0, 6],
      alignment: "center",
    },
    providerName: { fontSize: 11, bold: true, margin: [0, 6, 0, 2] },
    providerAddress: { fontSize: 10, margin: [0, 0, 0, 4] },
    sectionHeader: { fontSize: 11, bold: true, margin: [0, 8, 0, 3] },
    legalReview: {
      fontSize: 9,
      color: "#cc4400",
      italics: true,
      background: "#fff8e1",
    },
  };
}

export function pdfToBuffer(docDef: TDocumentDefinitions): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const pdfDoc = printer.createPdfKitDocument(docDef);
    const chunks: Buffer[] = [];
    pdfDoc.on("data", (chunk: Buffer) => chunks.push(chunk));
    pdfDoc.on("end", () => resolve(Buffer.concat(chunks)));
    pdfDoc.on("error", reject);
    pdfDoc.end();
  });
}
