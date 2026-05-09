<<<<<<< HEAD
import type { TDocumentDefinitions } from "pdfmake/interfaces.js";
import pdfMake from "pdfmake/build/pdfmake.js";
import pdfFonts from "pdfmake/build/vfs_fonts.js";
=======
// @ts-ignore — @types/pdfmake not hoisted by pnpm; types resolve at runtime
import type { TDocumentDefinitions } from "pdfmake/interfaces.js";
import pdfMake from "pdfmake/build/pdfmake.js";
import pdfFonts from "pdfmake/build/vfs_fonts.js";
import { getLogoDataUrl } from "../../../assets/logo.js";
>>>>>>> develop
import {
  createTenantDb,
  patients,
  vitalSigns,
  sisAssessments,
  carePlans,
  carePlanItems,
  expertAssessments,
  woundDocumentation,
  eq,
  and,
  desc,
} from "@aivio/db";

(pdfMake as any).vfs = (pdfFonts as any).vfs;

export async function generatePatientPdf(
  patientId: string,
  tenantId: string,
  modules: string[]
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

<<<<<<< HEAD
  const content: any[] = [
=======
  const logoDataUrl = getLogoDataUrl();
  const content: any[] = [
    ...(logoDataUrl ? [{ image: logoDataUrl, width: 160, margin: [0, 0, 0, 12] }] : []),
>>>>>>> develop
    { text: "MDK Pflegedokumentation", style: "header" },
    {
      text: `${patientName}${birthdate ? `, geb. ${birthdate}` : ""}`,
      style: "subheader",
    },
  ];

  if (modules.includes("vitals")) {
    const rows = await db.query.vitalSigns.findMany({
      where: and(eq(vitalSigns.patientId, patientId), eq(vitalSigns.tenantId, tenantId as any)),
      orderBy: desc(vitalSigns.recordedAt),
      limit: 10,
    } as any);

    content.push({ text: "Vitalwerte", style: "sectionTitle" });

    if (rows.length === 0) {
      content.push({ text: "Keine Vitalwerte vorhanden." });
    } else {
      const tableBody: any[][] = [
        [
          { text: "Datum", bold: true },
          { text: "Blutdruck", bold: true },
          { text: "Puls", bold: true },
          { text: "Temp.", bold: true },
          { text: "O2%", bold: true },
          { text: "BZ", bold: true },
          { text: "Gewicht", bold: true },
          { text: "Schmerz", bold: true },
        ],
      ];

      for (const row of rows) {
        const r = row as any;
        const date = r.recordedAt ? new Date(r.recordedAt).toLocaleDateString("de-DE") : "";
        const bp =
          r.systolicBp != null && r.diastolicBp != null ? `${r.systolicBp}/${r.diastolicBp}` : "-";
        tableBody.push([
          date,
          bp,
          r.pulse != null ? String(r.pulse) : "-",
          r.temperature != null ? `${r.temperature} °C` : "-",
          r.o2Saturation != null ? `${r.o2Saturation}%` : "-",
          r.bloodGlucose != null ? `${r.bloodGlucose} mg/dl` : "-",
          r.weight != null ? `${r.weight} kg` : "-",
          r.painNrs != null ? String(r.painNrs) : "-",
        ]);
      }

      content.push({
        table: { headerRows: 1, body: tableBody },
        layout: "lightHorizontalLines",
      });
    }
  }

  if (modules.includes("sis")) {
    const sis = await db.query.sisAssessments.findFirst({
      where: and(
        eq(sisAssessments.patientId, patientId),
        eq(sisAssessments.tenantId, tenantId as any)
      ),
      orderBy: desc(sisAssessments.assessmentDate),
    } as any);

    content.push({ text: "SIS-Einschätzung", style: "sectionTitle" });

    if (!sis) {
      content.push({ text: "Keine SIS-Einschätzung vorhanden." });
    } else {
      const s = sis as any;
      const fieldLabels: [string, string][] = [
        ["thematicField1", "Themenfeld 1: Kognition und Kommunikation"],
        ["thematicField2", "Themenfeld 2: Mobilität und Beweglichkeit"],
        ["thematicField3", "Themenfeld 3: Krankheitsbezogene Anforderungen"],
        ["thematicField4", "Themenfeld 4: Selbstversorgung"],
        ["thematicField5", "Themenfeld 5: Leben in sozialen Beziehungen"],
        ["thematicField6", "Themenfeld 6: Haushaltsführung"],
      ];

      const items: any[] = [];
      for (const [key, label] of fieldLabels) {
        if (s[key]) {
          items.push({ text: label, bold: true, margin: [0, 4, 0, 2] });
          items.push({ text: JSON.stringify(s[key], null, 2), fontSize: 9 });
        }
      }

      if (s.mainProblem) {
        items.push({
          text: "Hauptproblem / Ressource",
          bold: true,
          margin: [0, 4, 0, 2],
        });
        items.push({ text: s.mainProblem });
      }

      if (items.length === 0) {
        content.push({ text: "Keine Themenfelder eingetragen." });
      } else {
        content.push(...items);
      }
    }
  }

  if (modules.includes("care-plan")) {
    const plan = await db.query.carePlans.findFirst({
      where: and(
        eq(carePlans.patientId, patientId),
        eq(carePlans.tenantId, tenantId as any),
        eq(carePlans.status, "ACTIVE" as any)
      ),
    } as any);

    content.push({ text: "Maßnahmenplanung", style: "sectionTitle" });

    if (!plan) {
      content.push({ text: "Kein aktiver Maßnahmenplan vorhanden." });
    } else {
      const p = plan as any;
      content.push({
        text: `Gültig ab: ${p.validFrom}${p.validTo ? `  –  ${p.validTo}` : ""}`,
        margin: [0, 0, 0, 6],
      });

      const items = await db.query.carePlanItems.findMany({
        where: eq(carePlanItems.carePlanId, p.id),
      } as any);

      if (items.length === 0) {
        content.push({ text: "Keine Maßnahmen eingetragen." });
      } else {
        content.push({
          ol: (items as any[]).map((item: any) => item.description),
        });
      }
    }
  }

  if (modules.includes("expert")) {
    const assessments = await db.query.expertAssessments.findMany({
      where: and(
        eq(expertAssessments.patientId, patientId),
        eq(expertAssessments.tenantId, tenantId as any)
      ),
      orderBy: desc(expertAssessments.assessmentDate),
    } as any);

    content.push({ text: "Expertenstandards", style: "sectionTitle" });

    if (assessments.length === 0) {
      content.push({ text: "Keine Expertenstandard-Einschätzungen vorhanden." });
    } else {
      const grouped: Record<string, any[]> = {};
      for (const a of assessments as any[]) {
        if (!grouped[a.standardType]) grouped[a.standardType] = [];
        grouped[a.standardType].push(a);
      }

      for (const [type, entries] of Object.entries(grouped)) {
        content.push({ text: type, bold: true, margin: [0, 6, 0, 2] });
        const tableBody: any[][] = [
          [
            { text: "Datum", bold: true },
            { text: "Score", bold: true },
            { text: "Risikostufe", bold: true },
          ],
        ];
        for (const entry of entries) {
          tableBody.push([
            entry.assessmentDate ?? "",
            entry.score != null ? String(entry.score) : "-",
            entry.riskLevel ?? "-",
          ]);
        }
        content.push({
          table: { headerRows: 1, body: tableBody },
          layout: "lightHorizontalLines",
        });
      }
    }
  }

  if (modules.includes("wounds")) {
    const wounds = await db.query.woundDocumentation.findMany({
      where: and(
        eq(woundDocumentation.patientId, patientId),
        eq(woundDocumentation.tenantId, tenantId as any)
      ),
      orderBy: desc(woundDocumentation.assessmentDate),
    } as any);

    content.push({ text: "Wunddokumentation", style: "sectionTitle" });

    if (wounds.length === 0) {
      content.push({ text: "Keine Wunddokumentation vorhanden." });
    } else {
      for (const wound of wounds as any[]) {
        content.push({
          text: `${wound.assessmentDate} – ${wound.woundLocation} (${wound.woundType})`,
          bold: true,
          margin: [0, 6, 0, 2],
        });

        const details: any[] = [];

        if (wound.woundStage) {
          details.push(`Stadium: ${wound.woundStage}`);
        }

        const dims: string[] = [];
        if (wound.lengthMm != null) dims.push(`L: ${wound.lengthMm} mm`);
        if (wound.widthMm != null) dims.push(`B: ${wound.widthMm} mm`);
        if (wound.depthMm != null) dims.push(`T: ${wound.depthMm} mm`);
        if (dims.length > 0) {
          details.push(`Maße: ${dims.join(", ")}`);
        }

        if (wound.exudateType || wound.exudateAmount) {
          const ex = [wound.exudateType, wound.exudateAmount].filter(Boolean).join(", ");
          details.push(`Exsudat: ${ex}`);
        }

        if (wound.surroundingTissue) {
          details.push(`Umgebungsgewebe: ${wound.surroundingTissue}`);
        }

        if (wound.treatmentUsed) {
          details.push(`Behandlung: ${wound.treatmentUsed}`);
        }

        if (wound.dressingType) {
          details.push(`Verband: ${wound.dressingType}`);
        }

        if (wound.notes) {
          details.push(`Notizen: ${wound.notes}`);
        }

        if (details.length > 0) {
          content.push({ ul: details });
        }
      }
    }
  }

  const docDefinition: TDocumentDefinitions = {
    pageSize: "A4",
    content,
    styles: {
      header: { fontSize: 18, bold: true },
      subheader: { fontSize: 12, margin: [0, 5, 0, 10] },
      sectionTitle: { fontSize: 14, bold: true, margin: [0, 15, 0, 5] },
    },
  };

  return new Promise<Buffer>((resolve) => {
    const doc = (pdfMake as any).createPdf(docDefinition);
    doc.getBuffer((buf: Buffer) => resolve(buf));
  });
}
