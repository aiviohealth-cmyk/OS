// @ts-nocheck
import { createTenantDb, asTenantId } from "@aivio/db";
import { tours, visits, tourVersions } from "@aivio/db";
import type { TourVersion, VisitSnapshot } from "@aivio/db";
import { eq, and, asc, desc, isNull, max } from "@aivio/db";

export class TourVersionsService {
  /**
   * Save current tour state as a new version snapshot.
   * Returns the created version record.
   */
  async saveDraft(
    tenantId: string,
    tourId: string,
    comment?: string,
  ): Promise<TourVersion> {
    const db = await createTenantDb(asTenantId(tenantId));

    // Verify tour exists
    const [tour] = await db
      .select()
      .from(tours)
      .where(
        and(
          eq(tours.id, tourId),
          eq(tours.tenantId, tenantId),
          isNull(tours.deletedAt),
        ),
      );
    if (!tour) throw new Error(`Tour ${tourId} not found`);

    // Snapshot current visits
    const currentVisits = await db
      .select()
      .from(visits)
      .where(and(eq(visits.tourId, tourId), eq(visits.tenantId, tenantId)))
      .orderBy(asc(visits.sortOrder), asc(visits.scheduledAt));

    const snapshot: VisitSnapshot[] = currentVisits.map((v) => ({
      id: v.id,
      patientId: v.patientId,
      staffId: v.staffId,
      scheduledAt:
        v.scheduledAt instanceof Date
          ? v.scheduledAt.toISOString()
          : v.scheduledAt,
      sortOrder: v.sortOrder ?? 0,
      status: v.status,
      locationLat: v.locationLat ?? null,
      locationLon: v.locationLon ?? null,
    }));

    // Get next version number for this tour
    const [agg] = await db
      .select({ maxVersion: max(tourVersions.versionNumber) })
      .from(tourVersions)
      .where(eq(tourVersions.tourId, tourId));

    const nextVersion = ((agg?.maxVersion ?? 0) as number) + 1;

    const [version] = await db
      .insert(tourVersions)
      .values({
        tenantId,
        tourId,
        versionNumber: nextVersion,
        comment: comment ?? null,
        visitsSnapshot: snapshot,
        isReleased: false,
        releasedAt: null,
      } as any)
      .returning();

    return version;
  }

  /**
   * List last N versions for a tour (most recent first).
   * Returns lightweight list (no full snapshot body).
   */
  async listVersions(
    tenantId: string,
    tourId: string,
    limit = 10,
  ): Promise<Omit<TourVersion, "visitsSnapshot">[]> {
    const db = await createTenantDb(asTenantId(tenantId));

    const rows = await db
      .select({
        id: tourVersions.id,
        tenantId: tourVersions.tenantId,
        tourId: tourVersions.tourId,
        versionNumber: tourVersions.versionNumber,
        comment: tourVersions.comment,
        isReleased: tourVersions.isReleased,
        releasedAt: tourVersions.releasedAt,
        createdAt: tourVersions.createdAt,
      })
      .from(tourVersions)
      .where(
        and(
          eq(tourVersions.tourId, tourId),
          eq(tourVersions.tenantId, tenantId),
        ),
      )
      .orderBy(desc(tourVersions.versionNumber))
      .limit(limit);

    return rows;
  }

  /**
   * Get a specific version including the full visits snapshot.
   */
  async getVersion(
    tenantId: string,
    tourId: string,
    versionId: string,
  ): Promise<TourVersion | undefined> {
    const db = await createTenantDb(asTenantId(tenantId));
    const [version] = await db
      .select()
      .from(tourVersions)
      .where(
        and(
          eq(tourVersions.id, versionId),
          eq(tourVersions.tourId, tourId),
          eq(tourVersions.tenantId, tenantId),
        ),
      );
    return version;
  }

  /**
   * Release a tour: saves current state as a released version, sets tour status
   * to "scheduled" (visible to nurses), then creates a new auto draft-version.
   * Returns the released version.
   */
  async releaseTour(
    tenantId: string,
    tourId: string,
    comment?: string,
  ): Promise<{ version: TourVersion; nextDraftVersion: TourVersion }> {
    const db = await createTenantDb(asTenantId(tenantId));

    // Verify tour
    const [tour] = await db
      .select()
      .from(tours)
      .where(
        and(
          eq(tours.id, tourId),
          eq(tours.tenantId, tenantId),
          isNull(tours.deletedAt),
        ),
      );
    if (!tour) throw new Error(`Tour ${tourId} not found`);

    // Snapshot current visits
    const currentVisits = await db
      .select()
      .from(visits)
      .where(and(eq(visits.tourId, tourId), eq(visits.tenantId, tenantId)))
      .orderBy(asc(visits.sortOrder), asc(visits.scheduledAt));

    const snapshot: VisitSnapshot[] = currentVisits.map((v) => ({
      id: v.id,
      patientId: v.patientId,
      staffId: v.staffId,
      scheduledAt:
        v.scheduledAt instanceof Date
          ? v.scheduledAt.toISOString()
          : v.scheduledAt,
      sortOrder: v.sortOrder ?? 0,
      status: v.status,
      locationLat: v.locationLat ?? null,
      locationLon: v.locationLon ?? null,
    }));

    // Determine next version number
    const [agg] = await db
      .select({ maxVersion: max(tourVersions.versionNumber) })
      .from(tourVersions)
      .where(eq(tourVersions.tourId, tourId));
    const nextVersion = ((agg?.maxVersion ?? 0) as number) + 1;

    const now = new Date();

    // Insert released version
    const [releasedVersion] = await db
      .insert(tourVersions)
      .values({
        tenantId,
        tourId,
        versionNumber: nextVersion,
        comment: comment ?? null,
        visitsSnapshot: snapshot,
        isReleased: true,
        releasedAt: now,
      } as any)
      .returning();

    // Update tour status to "scheduled" (nurses can now see it)
    await db
      .update(tours)
      .set({ status: "scheduled", updatedAt: now } as any)
      .where(and(eq(tours.id, tourId), eq(tours.tenantId, tenantId)));

    // Create follow-up draft version with the same snapshot (starting point for next edits)
    const [nextDraftVersion] = await db
      .insert(tourVersions)
      .values({
        tenantId,
        tourId,
        versionNumber: nextVersion + 1,
        comment: "Automatischer Entwurf nach Freigabe",
        visitsSnapshot: snapshot,
        isReleased: false,
        releasedAt: null,
      } as any)
      .returning();

    return { version: releasedVersion, nextDraftVersion };
  }
}

export const tourVersionsService = new TourVersionsService();
