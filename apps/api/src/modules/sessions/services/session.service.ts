import {
  type TenantId,
  createTenantDb,
  sessions,
  sessionTranscriptionChunks,
  docEntries,
  eq,
  and,
  inArray,
  sql,
} from "@aivio/db";
import type {
  SessionStart,
  SessionStop,
  SessionTranscription,
  SessionRelease,
  OfflineSessionItem,
} from "../schemas/index.js";

export class SessionService {
  private tenantId: TenantId;

  constructor(tenantId: TenantId) {
    this.tenantId = tenantId;
  }

  async start(data: SessionStart, staffId: string) {
    const db = await createTenantDb(this.tenantId);

    // Idempotency: if session_local_id already exists, return existing session
    if (data.sessionLocalId) {
      const existing = await db.query.sessions.findFirst({
        where: and(
          eq(sessions.tenantId, this.tenantId),
          eq(sessions.sessionLocalId, data.sessionLocalId),
        ),
      });
      if (existing) return existing;
    }

    const [session] = await db
      .insert(sessions)
      .values({
        tenantId: this.tenantId,
        patientId: data.patientId,
        staffId,
        tourId: data.tourId ?? null,
        geofenceTrigger: data.geofenceTrigger,
        startLat: data.startLat ?? null,
        startLng: data.startLng ?? null,
        sessionLocalId: data.sessionLocalId ?? null,
        status: "active",
      } as any)
      .returning();

    return session;
  }

  async stop(sessionId: string, data: SessionStop, staffId: string) {
    const db = await createTenantDb(this.tenantId);

    const session = await this.findOwnedSession(db, sessionId, staffId);
    if (!session)
      throw new Error("Session not found or not owned by staff member");
    if (session.status !== "active") throw new Error("Session is not active");

    const [updated] = await db
      .update(sessions)
      .set({
        status: "stopped",
        endReason: data.endReason,
        stoppedAt: new Date(),
        updatedAt: new Date(),
      } as any)
      .where(
        and(eq(sessions.id, sessionId), eq(sessions.tenantId, this.tenantId)),
      )
      .returning();

    return updated;
  }

  async get(sessionId: string) {
    const db = await createTenantDb(this.tenantId);

    const session = await db.query.sessions.findFirst({
      where: and(
        eq(sessions.id, sessionId),
        eq(sessions.tenantId, this.tenantId),
      ),
    });

    if (!session) return null;

    const chunks = await db.query.sessionTranscriptionChunks.findMany({
      where: and(
        eq(sessionTranscriptionChunks.sessionId, sessionId),
        eq(sessionTranscriptionChunks.tenantId, this.tenantId),
      ),
    });

    return { ...session, transcriptionChunks: chunks };
  }

  async addTranscription(
    sessionId: string,
    data: SessionTranscription,
    staffId: string,
  ) {
    const db = await createTenantDb(this.tenantId);

    const session = await this.findOwnedSession(db, sessionId, staffId);
    if (!session)
      throw new Error("Session not found or not owned by staff member");
    if (session.status === "released")
      throw new Error("Cannot add transcription to released session");

    const [chunk] = await db
      .insert(sessionTranscriptionChunks)
      .values({
        tenantId: this.tenantId,
        sessionId,
        rawText: data.rawText ?? null,
        extractedVitalSigns: data.extractedVitalSigns ?? null,
        extractedLeistungen: data.extractedLeistungen ?? null,
        extractedZusatzleistungen: data.extractedZusatzleistungen ?? null,
        chunkIndex: String(data.chunkIndex),
        clientTimestamp: data.clientTimestamp
          ? new Date(data.clientTimestamp)
          : null,
      } as any)
      .returning();

    return chunk;
  }

  async release(sessionId: string, data: SessionRelease, staffId: string) {
    const db = await createTenantDb(this.tenantId);

    const session = await this.findOwnedSession(db, sessionId, staffId);
    if (!session)
      throw new Error("Session not found or not owned by staff member");
    if (session.status === "released")
      throw new Error("Session already released");
    if (session.status === "active")
      throw new Error("Session must be stopped before release");

    // Write release data into a VISIT_NOTE doc_entry for this patient
    const [docEntry] = await db
      .insert(docEntries)
      .values({
        tenantId: this.tenantId,
        patientId: session.patientId,
        docType: "VISIT_NOTE",
        createdBy: staffId,
        content: {
          vitalSigns: data.vitalSigns ?? {},
          completedLeistungen: data.completedLeistungen ?? [],
          pflegebericht: data.pflegebericht ?? "",
          // ⚡ Zusatzleistungs-Markierungen stored separately for Phase 3 engine
          zusatzleistungen: (data.zusatzleistungen ?? []).filter(
            (z) => z.confirmed,
          ),
          zusatzleistungenPending: (data.zusatzleistungen ?? []).filter(
            (z) => !z.confirmed,
          ),
          uncompletedLeistungen: data.uncompletedLeistungen ?? [],
          sessionId,
        },
        status: "FINAL",
      } as any)
      .returning();

    const [updated] = await db
      .update(sessions)
      .set({
        status: "released",
        releasedAt: new Date(),
        releaseData: data,
        docEntryId: docEntry!.id,
        updatedAt: new Date(),
      } as any)
      .where(
        and(eq(sessions.id, sessionId), eq(sessions.tenantId, this.tenantId)),
      )
      .returning();

    return { session: updated, docEntry };
  }

  async sync(items: OfflineSessionItem[], staffId: string) {
    const results: Array<{
      sessionLocalId: string;
      status: "created" | "skipped";
      sessionId?: string;
    }> = [];

    for (const item of items) {
      const db = await createTenantDb(this.tenantId);

      // Deduplicate: if already synced return without error
      const existing = await db.query.sessions.findFirst({
        where: and(
          eq(sessions.tenantId, this.tenantId),
          eq(sessions.sessionLocalId, item.sessionLocalId),
        ),
      });

      if (existing) {
        results.push({
          sessionLocalId: item.sessionLocalId,
          status: "skipped",
          sessionId: existing.id,
        });
        continue;
      }

      // Determine final session status
      const finalStatus =
        item.status === "released"
          ? "released"
          : item.status === "stopped"
            ? "stopped"
            : "synced";

      let docEntryId: string | null = null;
      if (item.releaseData && finalStatus === "released") {
        const [docEntry] = await db
          .insert(docEntries)
          .values({
            tenantId: this.tenantId,
            patientId: item.patientId,
            docType: "VISIT_NOTE",
            createdBy: staffId,
            content: {
              vitalSigns: item.releaseData.vitalSigns ?? {},
              completedLeistungen: item.releaseData.completedLeistungen ?? [],
              pflegebericht: item.releaseData.pflegebericht ?? "",
              zusatzleistungen: (
                item.releaseData.zusatzleistungen ?? []
              ).filter((z) => z.confirmed),
              zusatzleistungenPending: (
                item.releaseData.zusatzleistungen ?? []
              ).filter((z) => !z.confirmed),
              uncompletedLeistungen:
                item.releaseData.uncompletedLeistungen ?? [],
              offlineSync: true,
            },
            status: "FINAL",
            clientId: item.sessionLocalId,
          } as any)
          .returning();
        docEntryId = docEntry!.id;
      }

      const [session] = await db
        .insert(sessions)
        .values({
          tenantId: this.tenantId,
          patientId: item.patientId,
          staffId,
          tourId: item.tourId ?? null,
          geofenceTrigger: item.geofenceTrigger,
          startLat: item.startLat ?? null,
          startLng: item.startLng ?? null,
          endReason: item.endReason ?? null,
          stoppedAt: item.stoppedAt ? new Date(item.stoppedAt) : null,
          releasedAt:
            item.releaseData && finalStatus === "released" ? new Date() : null,
          releaseData: item.releaseData ?? null,
          sessionLocalId: item.sessionLocalId,
          docEntryId,
          status: finalStatus,
          createdAt: new Date(item.startedAt),
        } as any)
        .returning();

      // Insert transcription chunks if present
      if (item.transcriptionChunks?.length) {
        await db.insert(sessionTranscriptionChunks).values(
          item.transcriptionChunks.map((chunk) => ({
            tenantId: this.tenantId,
            sessionId: session!.id,
            rawText: chunk.rawText ?? null,
            extractedVitalSigns: chunk.extractedVitalSigns ?? null,
            extractedLeistungen: chunk.extractedLeistungen ?? null,
            extractedZusatzleistungen: chunk.extractedZusatzleistungen ?? null,
            chunkIndex: String(chunk.chunkIndex),
            clientTimestamp: chunk.clientTimestamp
              ? new Date(chunk.clientTimestamp)
              : null,
          })) as any,
        );
      }

      results.push({
        sessionLocalId: item.sessionLocalId,
        status: "created",
        sessionId: session!.id,
      });
    }

    return results;
  }

  private async findOwnedSession(
    db: Awaited<ReturnType<typeof createTenantDb>>,
    sessionId: string,
    staffId: string,
  ) {
    return db.query.sessions.findFirst({
      where: and(
        eq(sessions.id, sessionId),
        eq(sessions.tenantId, this.tenantId),
        eq(sessions.staffId, staffId),
      ),
    });
  }
}
