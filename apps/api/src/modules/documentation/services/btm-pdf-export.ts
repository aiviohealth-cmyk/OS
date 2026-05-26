import type { TDocumentDefinitions } from "pdfmake/interfaces.js";
import pdfMake from "pdfmake/build/pdfmake.js";
import pdfFonts from "pdfmake/build/vfs_fonts.js";
import { getLogoDataUrl } from "../../../assets/logo.js";
import {
  createTenantDb,
  narcoticAdministrations,
  narcoticPrescriptions,
  patients,
  eq,
  and,
  desc,
  gte,
  lt,
} from "@aivio/db";

(pdfMake as any).vfs = (pdfFonts as any).vfs;

export async function generateBtmTagesnachweisPdf(
  patientId: string,
  tenantId: string,
  date: Date
): Promise<Buffer> {
  const db = await createTenantDb(tenantId as any);

  const patient = await db.query.patients.findFirst({
    where: and(eq(patients.id, patientId), eq(patients.tenantId, tenantId as any)),
  });

  if (!patient) {
    throw new Error("Patient not found");
  }

  const patientName = `${(patient as any).firstName} ${(patient as any).lastName}`;
  const birthdate = (patient as any).dateOfBirth ?? "";

  const startOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const endOfDay = new Date(startOfDay);
  endOfDay.setDate(endOfDay.getDate() + 1);

  const administrations = await db
    .select()
    .from(narcoticAdministrations)
    .where(
      and(
        eq(narcoticAdministrations.patientId, patientId),
        gte(narcoticAdministrations.zeitpunkt, startOfDay),
        lt(narcoticAdministrations.zeitpunkt, endOfDay)
      )
    )
    .orderBy(desc(narcoticAdministrations.zeitpunkt));

  const prescriptions = await db
    .selectDistinct()
    .from(narcoticPrescriptions)
    .where(
      and(
        eq(narcoticPrescriptions.patientId, patientId),
        eq(narcoticPrescriptions.status, "active")
      )
    );

  const logoDataUrl = getLogoDataUrl();
  const content: any[] = [
    ...(logoDataUrl ? [{ image: logoDataUrl, width: 160, margin: [0, 0, 0, 12] }] : []),
    { text: "BtM-Tagesnachweis", style: "header" },
    {
      text: `${patientName}${birthdate ? `, geb. ${birthdate}` : ""}`,
      style: "subheader",
    },
    {
      text: `Datum: ${date.toLocaleDateString("de-DE")}`,
      style: "date",
      margin: [0, 0, 0, 10],
    },
  ];

  content.push({ text: "Aktive Verordnungen", style: "sectionTitle" });
  if (prescriptions.length === 0) {
    content.push({ text: "Keine aktiven Verordnungen vorhanden.", italics: true });
  } else {
    const prescriptionTableBody: any[][] = [
      [
        { text: "Präparat", bold: true },
        { text: "Wirkstoff", bold: true },
        { text: "Menge", bold: true },
        { text: "Einheit", bold: true },
        { text: "Dosierung", bold: true },
        { text: "Gültigkeit", bold: true },
      ],
    ];

    for (const p of prescriptions) {
      prescriptionTableBody.push([
        p.praeparatName,
        p.wirkstoff,
        p.menge,
        p.einheit,
        p.dosierung,
        `${new Date(p.gueltigAb).toLocaleDateString("de-DE")} - ${new Date(p.gueltigBis).toLocaleDateString("de-DE")}`,
      ]);
    }

    content.push({
      table: { headerRows: 1, body: prescriptionTableBody },
      layout: "lightHorizontalLines",
    });
  }

  content.push({ text: "Dokumentierte Gaben", style: "sectionTitle", margin: [0, 15, 0, 5] });
  if (administrations.length === 0) {
    content.push({ text: "Keine Gaben für diesen Tag dokumentiert.", italics: true });
  } else {
    const adminTableBody: any[][] = [
      [
        { text: "Uhrzeit", bold: true },
        { text: "Präparat", bold: true },
        { text: "Wirkstoff", bold: true },
        { text: "Menge", bold: true },
        { text: "Einheit", bold: true },
        { text: "Status", bold: true },
        { text: "Pflegekraft", bold: true },
        { text: "Notizen", bold: true },
      ],
    ];

    for (const admin of administrations) {
      adminTableBody.push([
        admin.zeitpunkt.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }),
        admin.praeparatName,
        admin.wirkstoff,
        admin.menge,
        admin.einheit,
        admin.status === "administered"
          ? "verabreicht"
          : admin.status === "cancelled"
            ? "abgebrochen"
            : "Fehler",
        admin.pflegekraftSignatur,
        admin.notizen || "-",
      ]);
    }

    content.push({
      table: { headerRows: 1, body: adminTableBody },
      layout: "lightHorizontalLines",
    });
  }

  const dateStr = date.toLocaleDateString("de-DE");
  content.push({
    text: "\nRechtliche Grundlage: BtMG §13, BtMVV §9\nDigitale Signatur rechtsgleich per BMG-Empfehlung 2022 bei 2FA-Login",
    style: "legal",
    margin: [0, 20, 0, 0],
  });

  content.push({
    text: `\nErstellt am: ${new Date().toLocaleString("de-DE")}`,
    style: "footer",
  });

  const docDefinition: TDocumentDefinitions = {
    pageSize: "A4",
    content,
    styles: {
      header: { fontSize: 18, bold: true, margin: [0, 0, 0, 10] },
      subheader: { fontSize: 12, margin: [0, 5, 0, 10] },
      date: { fontSize: 10, color: "#666" },
      sectionTitle: { fontSize: 14, bold: true, margin: [0, 15, 0, 5] },
      legal: { fontSize: 8, color: "#999", italics: true },
      footer: { fontSize: 8, color: "#999" },
    },
  };

  return new Promise<Buffer>((resolve) => {
    const doc = (pdfMake as any).createPdf(docDefinition);
    doc.getBuffer((buf: Buffer) => resolve(buf));
  });
}
