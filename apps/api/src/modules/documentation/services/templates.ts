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
      {
        name: "Quick Visit Note",
        docType: "VISIT_NOTE" as const,
        schema: {
          type: "object",
          properties: {
            observations: { type: "string" },
            actions: { type: "string" },
            nextReview: { type: "string" },
          },
        },
        defaultContent: {
          observations: "",
          actions: "",
        },
        isSystem: true,
      },
      {
        name: "Wound Assessment",
        docType: "WOUND" as const,
        schema: {
          type: "object",
          properties: {
            location: { type: "string" },
            size: { type: "string" },
            appearance: { type: "string" },
            drainage: { type: "string" },
            treatment: { type: "string" },
          },
        },
        isSystem: true,
      },
      {
        name: "Medication Administration",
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
