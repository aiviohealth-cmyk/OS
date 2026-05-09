import {
  type TenantId,
  createTenantDb,
  dataImportSessions,
  dataImportRows,
  staff,
} from "@aivio/db";
import { eq, and, sql } from "@aivio/db";
import * as XLSX from "xlsx";
import {
  autoMapStaffColumns,
  applyStaffMapping,
  validateMappedStaffRow,
} from "./column-mapper.js";
import { StaffService } from "../../stammdaten/services/staff.js";

export class StaffImportService {
  private tenantId: TenantId;

  constructor(tenantId: TenantId) {
    this.tenantId = tenantId;
  }

  async uploadFile(
    fileBuffer: Buffer,
    fileName: string,
  ): Promise<{
    sessionId: string;
    suggestedMapping: Record<string, string>;
    headers: string[];
    rowCount: number;
  }> {
    const workbook = XLSX.read(fileBuffer, { type: "buffer" });
    const sheet = workbook.Sheets[workbook.SheetNames[0] ?? ""];
    if (!sheet) throw new Error("Keine Tabelle in der Datei gefunden");

    const rows: Record<string, string>[] = XLSX.utils.sheet_to_json(sheet, {
      defval: "",
      raw: false,
    });

    if (rows.length === 0) throw new Error("Datei enthält keine Daten");

    const headers = Object.keys(rows[0] ?? {});
    const suggestedMapping = autoMapStaffColumns(headers);

    const db = await createTenantDb(this.tenantId);

    const [session] = await db
      .insert(dataImportSessions)
      .values({
        tenantId: this.tenantId,
        entityType: "staff",
        status: "mapping",
        fileName,
        headers,
        columnMapping: suggestedMapping as Record<string, string>,
        totalRows: rows.length,
      } as any)
      .returning();

    if (!session) throw new Error("Session konnte nicht erstellt werden");

    await db.insert(dataImportRows).values(
      rows.map((rawData, rowIndex) => ({
        tenantId: this.tenantId,
        sessionId: session.id,
        rowIndex,
        rawData,
        status: "pending" as const,
      })) as any,
    );

    return {
      sessionId: session.id,
      suggestedMapping: suggestedMapping as Record<string, string>,
      headers,
      rowCount: rows.length,
    };
  }

  async getSession(sessionId: string) {
    const db = await createTenantDb(this.tenantId);
    return db.query.dataImportSessions.findFirst({
      where: and(
        eq(dataImportSessions.id, sessionId),
        eq(dataImportSessions.tenantId, this.tenantId),
        eq(dataImportSessions.entityType, "staff"),
      ),
    });
  }

  async getRows(sessionId: string, page = 1, limit = 100) {
    const db = await createTenantDb(this.tenantId);
    const offset = (page - 1) * limit;

    const [rows, countResult] = await Promise.all([
      db.query.dataImportRows.findMany({
        where: and(
          eq(dataImportRows.sessionId, sessionId),
          eq(dataImportRows.tenantId, this.tenantId),
        ),
        limit,
        offset,
        orderBy: (t, { asc }) => [asc(t.rowIndex)],
      }),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(dataImportRows)
        .where(
          and(
            eq(dataImportRows.sessionId, sessionId),
            eq(dataImportRows.tenantId, this.tenantId),
          ),
        ),
    ]);

    return { rows, total: countResult[0]?.count ?? 0 };
  }

  async updateMapping(
    sessionId: string,
    columnMapping: Record<string, string>,
  ) {
    const db = await createTenantDb(this.tenantId);

    const [updated] = await db
      .update(dataImportSessions)
      .set({ columnMapping, updatedAt: new Date() } as any)
      .where(
        and(
          eq(dataImportSessions.id, sessionId),
          eq(dataImportSessions.tenantId, this.tenantId),
          eq(dataImportSessions.entityType, "staff"),
        ),
      )
      .returning();

    return updated;
  }

  async confirmImport(
    sessionId: string,
  ): Promise<{ importedRows: number; errorRows: number; skippedRows: number }> {
    const db = await createTenantDb(this.tenantId);

    const session = await this.getSession(sessionId);
    if (!session) throw new Error("Import-Session nicht gefunden");
    if (session.status === "confirmed")
      throw new Error("Import wurde bereits ausgeführt");
    if (session.status === "cancelled")
      throw new Error("Import wurde abgebrochen");

    const mapping = session.columnMapping as Record<string, string>;
    const allRows = await db.query.dataImportRows.findMany({
      where: and(
        eq(dataImportRows.sessionId, sessionId),
        eq(dataImportRows.tenantId, this.tenantId),
      ),
      orderBy: (t, { asc }) => [asc(t.rowIndex)],
    });

    const staffSvc = new StaffService(this.tenantId);
    let importedRows = 0;
    let errorRows = 0;
    let skippedRows = 0;

    for (const row of allRows) {
      const rawData = row.rawData as Record<string, string>;
      const mapped = applyStaffMapping(rawData, mapping);
      const validationError = validateMappedStaffRow(mapped);

      if (validationError) {
        await db
          .update(dataImportRows)
          .set({
            status: "error",
            error: validationError,
            mappedData: mapped,
          } as any)
          .where(eq(dataImportRows.id, row.id));
        errorRows++;
        continue;
      }

      // Duplicate detection: check (tenantId, firstName, lastName, dateOfBirth) against staff table
      const conditions: any[] = [
        eq(staff.tenantId, this.tenantId),
        eq(staff.firstName, mapped["firstName"] ?? ""),
        eq(staff.lastName, mapped["lastName"] ?? ""),
        sql`${staff.deletedAt} IS NULL`,
      ];

      if (mapped["dateOfBirth"]) {
        conditions.push(eq(staff.dateOfBirth, mapped["dateOfBirth"]));
      }

      const duplicate = await db.query.staff.findFirst({
        where: and(...conditions),
      });

      if (duplicate) {
        await db
          .update(dataImportRows)
          .set({
            status: "skipped",
            error: "Duplikat: Mitarbeiter bereits vorhanden",
            mappedData: mapped,
          } as any)
          .where(eq(dataImportRows.id, row.id));
        skippedRows++;
        continue;
      }

      try {
        const qualRaw = mapped["qualifications"] ?? "";
        const qualifications = qualRaw
          ? qualRaw
              .split(/[,;|]/)
              .map((q) => q.trim())
              .filter(Boolean)
          : [];

        const created = await staffSvc.create({
          firstName: mapped["firstName"] ?? "",
          lastName: mapped["lastName"] ?? "",
          dateOfBirth: mapped["dateOfBirth"],
          gender: mapped["gender"],
          phone: mapped["phone"],
          email: mapped["email"],
          street: mapped["street"],
          houseNumber: mapped["houseNumber"],
          postalCode: mapped["postalCode"],
          city: mapped["city"],
          employmentType: (mapped["employmentType"] as any) ?? "teilzeit",
          qualifications,
          startDate: mapped["startDate"],
        } as any);

        await db
          .update(dataImportRows)
          .set({
            status: "ok",
            mappedData: mapped,
            createdEntityId: created?.id,
          } as any)
          .where(eq(dataImportRows.id, row.id));
        importedRows++;
      } catch (err) {
        await db
          .update(dataImportRows)
          .set({
            status: "error",
            error: err instanceof Error ? err.message : "Unbekannter Fehler",
            mappedData: mapped,
          } as any)
          .where(eq(dataImportRows.id, row.id));
        errorRows++;
      }
    }

    await db
      .update(dataImportSessions)
      .set({
        status: "confirmed",
        importedRows,
        errorRows,
        skippedRows,
        updatedAt: new Date(),
      } as any)
      .where(eq(dataImportSessions.id, sessionId));

    return { importedRows, errorRows, skippedRows };
  }

  async cancelImport(sessionId: string) {
    const db = await createTenantDb(this.tenantId);

    const [updated] = await db
      .update(dataImportSessions)
      .set({ status: "cancelled", updatedAt: new Date() } as any)
      .where(
        and(
          eq(dataImportSessions.id, sessionId),
          eq(dataImportSessions.tenantId, this.tenantId),
          eq(dataImportSessions.entityType, "staff"),
        ),
      )
      .returning();

    return updated;
  }
}
