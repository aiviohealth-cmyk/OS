import {
  type TenantId,
  createTenantDb,
  docTemplates,
  eq,
} from "@aivio/db";

export class DocTemplatesService {
  private tenantId: TenantId;

  constructor(tenantId: TenantId) {
    this.tenantId = tenantId;
  }

  async getTemplates() {
    const db = await createTenantDb(this.tenantId);

    return db.query.docTemplates.findMany({
      where: (template, { or, eq: eq2 }) =>
        or(
          eq2(template.tenantId, this.tenantId),
          eq2(template.isSystem, true)
        ),
    });
  }

  async getTemplatesByType(docType: string) {
    const db = await createTenantDb(this.tenantId);

    return db.query.docTemplates.findMany({
      where: (template, { and, or, eq: eq2 }) =>
        and(
          eq2(template.docType, docType as any),
          or(
            eq2(template.tenantId, this.tenantId),
            eq2(template.isSystem, true)
          )
        ),
    });
  }

  async seedSystemTemplates() {
    const db = await createTenantDb(this.tenantId);

    const systemTemplates = [
      // VISIT_NOTE templates
      {
        name: "Schnelle Verlaufsdokumentation",
        docType: "VISIT_NOTE" as const,
        schema: {
          type: "object",
          properties: {
            beobachtung: { type: "string" },
            aktion: { type: "string" },
            ergebnis: { type: "string" },
          },
        },
        defaultContent: { beobachtung: "", aktion: "", ergebnis: "" },
        isSystem: true,
      },
      {
        name: "Standardverlaufsdokumentation",
        docType: "VISIT_NOTE" as const,
        schema: {
          type: "object",
          properties: {
            observations: { type: "string" },
            actions: { type: "string" },
            nextReview: { type: "string" },
          },
        },
        defaultContent: { observations: "", actions: "" },
        isSystem: true,
      },
      {
        name: "Medikamentengabe",
        docType: "VISIT_NOTE" as const,
        schema: {
          type: "object",
          properties: {
            medikament: { type: "string" },
            dosierung: { type: "string" },
            applikationsform: { type: "string" },
            uhrzeit: { type: "string" },
            reaktion: { type: "string" },
          },
        },
        isSystem: true,
      },
      {
        name: "Sturzereignis",
        docType: "VISIT_NOTE" as const,
        schema: {
          type: "object",
          properties: {
            sturzort: { type: "string" },
            sturzhergang: { type: "string" },
            verletzungen: { type: "string" },
            sofortmassnahmen: { type: "string" },
            arztInformiert: { type: "boolean" },
            angehoerigeInformiert: { type: "boolean" },
          },
        },
        isSystem: true,
      },
      // WOUND templates
      {
        name: "Wundversorgung Standard",
        docType: "WOUND" as const,
        schema: {
          type: "object",
          properties: {
            lokalisation: { type: "string" },
            groesse: { type: "string" },
            tiefe: { type: "string" },
            wundrand: { type: "string" },
            exsudat: { type: "string" },
            massnahmen: { type: "string" },
            material: { type: "string" },
            naechsterTermin: { type: "string" },
          },
        },
        isSystem: true,
      },
      {
        name: "Dekubitusassessment",
        docType: "WOUND" as const,
        schema: {
          type: "object",
          properties: {
            bradenskala: { type: "number" },
            lokalisation: { type: "string" },
            grad: { type: "string", enum: ["1", "2", "3", "4"] },
            umgebung: { type: "string" },
            massnahmen: { type: "string" },
          },
        },
        isSystem: true,
      },
      // SIS templates
      {
        name: "SIS Erstassessment",
        docType: "SIS" as const,
        schema: {
          type: "object",
          properties: {
            kognition: { type: "string" },
            mobilitaet: { type: "string" },
            krankheitsbewältigung: { type: "string" },
            selbstversorgung: { type: "string" },
            sozialeBeziehungen: { type: "string" },
            wohnen: { type: "string" },
            risiken: { type: "string" },
            hauptproblem: { type: "string" },
          },
        },
        isSystem: true,
      },
      {
        name: "Schmerzassessment",
        docType: "SIS" as const,
        schema: {
          type: "object",
          properties: {
            lokalisation: { type: "string" },
            intensitaetNRS: { type: "number" },
            qualitaet: { type: "string" },
            ausloeser: { type: "string" },
            linderung: { type: "string" },
            medikation: { type: "string" },
          },
        },
        isSystem: true,
      },
      // MEDICATION templates
      {
        name: "Medikationsprotokoll",
        docType: "MEDICATION" as const,
        schema: {
          type: "object",
          properties: {
            medicationName: { type: "string" },
            dosage: { type: "string" },
            route: { type: "string" },
            time: { type: "string" },
            response: { type: "string" },
          },
        },
        isSystem: true,
      },
      // CARE_PLAN templates
      {
        name: "Maßnahmenplanung",
        docType: "CARE_PLAN" as const,
        schema: {
          type: "object",
          properties: {
            ziel: { type: "string" },
            massnahmen: { type: "string" },
            frequenz: { type: "string" },
            verantwortung: { type: "string" },
            evaluationsDatum: { type: "string" },
          },
        },
        isSystem: true,
      },
    ];

    try {
      for (const template of systemTemplates) {
        await db
          .insert(docTemplates)
          .values({
            tenantId: this.tenantId,
            ...template,
          } as any)
          .onConflictDoNothing();
      }
    } catch (error) {
      // Silently handle if templates already exist
    }
  }
}
