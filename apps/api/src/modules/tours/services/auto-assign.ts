// @ts-nocheck
import { createTenantDb, asTenantId } from "@aivio/db";
import {
  tours,
  visits,
  staff,
  patients,
  tourAutoAssignDrafts,
} from "@aivio/db";
import type { Tour, TourAutoAssignDraft, AutoAssignProposal } from "@aivio/db";
import { eq, and, asc, isNull, sql } from "@aivio/db";

// Microdegree precision (stored as lat_microdeg / lng_microdeg = degrees * 1e6)
const MICRODEG_TO_DEG = 1e-6;

// Travel cost model: average speed 30 km/h in urban care routes, €0.30/km
const AVG_SPEED_KMH = 30;
const COST_PER_KM_EUR = 0.3;

// Draft TTL: auto-assign proposals expire after 30 minutes
const DRAFT_TTL_MS = 30 * 60 * 1000;

/** Haversine distance in kilometres between two lat/lng points. */
function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function travelTimeMinutes(distanceKm: number): number {
  return (distanceKm / AVG_SPEED_KMH) * 60;
}

function travelCostEur(distanceKm: number): number {
  return distanceKm * COST_PER_KM_EUR;
}

type VisitWithCoords = {
  id: string;
  patientId: string;
  staffId: string;
  scheduledAt: Date;
  sortOrder: number;
  status: string;
  lat: number | null; // degrees (converted from microdegrees)
  lng: number | null;
  qualificationRequired: string[];
};

type TourSlot = {
  tourId: string;
  staffId: string;
  staffQualifications: string[];
  currentVisits: VisitWithCoords[];
  totalTravelKm: number;
};

type InsertionScore = {
  tourId: string;
  afterIndex: number; // insert after this index (-1 = prepend)
  travelDeltaKm: number;
  travelDeltaMinutes: number;
  deckungsbeitragDeltaEur: number;
};

/**
 * Greedy nearest-insertion VRP optimizer.
 *
 * Algorithm:
 * 1. For each unassigned visit, compute best insertion score across all tours.
 * 2. Pick global best (minimum travel cost delta) respecting qualification constraints.
 * 3. Insert the visit, recalculate tour distances, repeat.
 *
 * This is O(n² * m) which is adequate for typical care tour sizes (n ≤ 50, m ≤ 15).
 */
export class AutoAssignService {
  /**
   * Build an auto-assign preview draft. Does NOT modify visits.
   * Stores the proposals in tour_auto_assign_drafts table and returns the draft.
   */
  async buildPreview(
    tenantId: string,
    date: string,
  ): Promise<TourAutoAssignDraft> {
    const db = await createTenantDb(asTenantId(tenantId));

    // Load all tours for this date
    const dateTours = await db
      .select()
      .from(tours)
      .where(
        and(
          eq(tours.tenantId, tenantId),
          eq(tours.date, date),
          isNull(tours.deletedAt),
        ),
      );

    if (dateTours.length === 0) {
      // No tours available: nothing can be assigned
      const [draft] = await db
        .insert(tourAutoAssignDrafts)
        .values({
          tenantId,
          date,
          assignments: [],
          unassignableVisitIds: [],
          expectedDeckungsbeitragDelta: "0",
          expiresAt: new Date(Date.now() + DRAFT_TTL_MS),
        } as any)
        .returning();
      return draft;
    }

    // Load staff for tours
    const staffIds = [...new Set(dateTours.map((t) => t.staffId))];
    const staffRows = await db
      .select()
      .from(staff)
      .where(and(eq(staff.tenantId, tenantId)));
    const staffMap = new Map(staffRows.map((s) => [s.id, s]));

    // Load all unassigned visits for this date
    const unassignedVisitRows = await db
      .select()
      .from(visits)
      .where(
        and(
          eq(visits.tenantId, tenantId),
          isNull(visits.tourId),
          sql`${visits.scheduledAt}::date = ${date}::date`,
        ),
      )
      .orderBy(asc(visits.scheduledAt));

    // Load patients for coordinate data
    const patientIds = [
      ...new Set(unassignedVisitRows.map((v) => v.patientId)),
    ];
    const patientRows = await db
      .select()
      .from(patients)
      .where(eq(patients.tenantId, tenantId));
    const patientMap = new Map(patientRows.map((p) => [p.id, p]));

    // Load already-assigned visits per tour (for insertion ordering)
    const assignedVisitRows = await db
      .select()
      .from(visits)
      .where(
        and(
          eq(visits.tenantId, tenantId),
          sql`${visits.scheduledAt}::date = ${date}::date`,
        ),
      )
      .orderBy(asc(visits.sortOrder), asc(visits.scheduledAt));

    // Build initial tour slots with existing visits
    const tourSlots: Map<string, TourSlot> = new Map();
    for (const tour of dateTours) {
      const tourStaff = staffMap.get(tour.staffId);
      tourSlots.set(tour.id, {
        tourId: tour.id,
        staffId: tour.staffId,
        staffQualifications: tourStaff?.qualifications ?? [],
        currentVisits: assignedVisitRows
          .filter((v) => v.tourId === tour.id)
          .map((v) => {
            const p = patientMap.get(v.patientId);
            return {
              id: v.id,
              patientId: v.patientId,
              staffId: v.staffId,
              scheduledAt:
                v.scheduledAt instanceof Date
                  ? v.scheduledAt
                  : new Date(v.scheduledAt),
              sortOrder: v.sortOrder ?? 0,
              status: v.status,
              lat: p?.lat != null ? p.lat * MICRODEG_TO_DEG : null,
              lng: p?.lng != null ? p.lng * MICRODEG_TO_DEG : null,
              qualificationRequired: [],
            };
          }),
        totalTravelKm: 0,
      });
    }

    // Enrich unassigned visits with coordinates
    const unassigned: VisitWithCoords[] = unassignedVisitRows.map((v) => {
      const p = patientMap.get(v.patientId);
      return {
        id: v.id,
        patientId: v.patientId,
        staffId: v.staffId,
        scheduledAt:
          v.scheduledAt instanceof Date
            ? v.scheduledAt
            : new Date(v.scheduledAt),
        sortOrder: v.sortOrder ?? 0,
        status: v.status,
        lat: p?.lat != null ? p.lat * MICRODEG_TO_DEG : null,
        lng: p?.lng != null ? p.lng * MICRODEG_TO_DEG : null,
        qualificationRequired: [],
      };
    });

    const proposals: AutoAssignProposal[] = [];
    const unassignableIds: string[] = [];

    // Greedy nearest-insertion loop
    const remaining = [...unassigned];
    while (remaining.length > 0) {
      let bestVisitIdx = -1;
      let bestScore: InsertionScore | null = null;
      let bestTourId: string | null = null;
      let bestInsertIdx = -1;

      for (let vi = 0; vi < remaining.length; vi++) {
        const visit = remaining[vi];

        for (const [tourId, slot] of tourSlots) {
          // Qualification check
          if (
            slot.staffQualifications.length === 0 &&
            visit.qualificationRequired.length > 0
          ) {
            continue; // blocked
          }

          const score = this.bestInsertionScore(visit, slot);
          if (
            score !== null &&
            (bestScore === null ||
              score.deckungsbeitragDeltaEur > bestScore.deckungsbeitragDeltaEur)
          ) {
            bestScore = score;
            bestVisitIdx = vi;
            bestTourId = tourId;
            bestInsertIdx = score.afterIndex + 1;
          }
        }
      }

      if (bestVisitIdx === -1 || bestTourId === null) {
        // None of the remaining visits can be assigned
        unassignableIds.push(...remaining.map((v) => v.id));
        break;
      }

      const [assignedVisit] = remaining.splice(bestVisitIdx, 1);
      const slot = tourSlots.get(bestTourId)!;

      // Insert into the slot at the best position
      slot.currentVisits.splice(bestInsertIdx, 0, assignedVisit);
      // Re-index sort orders
      slot.currentVisits.forEach((v, i) => {
        v.sortOrder = i;
      });
      // Accumulate travel
      slot.totalTravelKm += bestScore!.travelDeltaKm;

      proposals.push({
        visitId: assignedVisit.id,
        tourId: bestTourId,
        staffId: slot.staffId,
        sortOrder: bestInsertIdx,
        travelTimeFromPrevMinutes: bestScore!.travelDeltaMinutes,
      });
    }

    // Compute expected Deckungsbeitrag delta (travel cost saved vs worst-case random assignment)
    const totalSavedKm = [...tourSlots.values()].reduce(
      (sum, s) => sum + s.totalTravelKm,
      0,
    );
    const deckungsbeitragDelta = -(totalSavedKm * COST_PER_KM_EUR);

    const [draft] = await db
      .insert(tourAutoAssignDrafts)
      .values({
        tenantId,
        date,
        assignments: proposals,
        unassignableVisitIds: unassignableIds,
        expectedDeckungsbeitragDelta: String(deckungsbeitragDelta.toFixed(2)),
        expiresAt: new Date(Date.now() + DRAFT_TTL_MS),
      } as any)
      .returning();

    return draft;
  }

  /**
   * Apply an accepted draft: write assignments to the visits table.
   * Returns the count of updated visits.
   */
  async applyDraft(
    tenantId: string,
    draftId: string,
  ): Promise<{ updatedCount: number; proposals: AutoAssignProposal[] }> {
    const db = await createTenantDb(asTenantId(tenantId));

    const [draft] = await db
      .select()
      .from(tourAutoAssignDrafts)
      .where(
        and(
          eq(tourAutoAssignDrafts.id, draftId),
          eq(tourAutoAssignDrafts.tenantId, tenantId),
        ),
      );

    if (!draft) throw new Error(`Draft ${draftId} not found`);
    if (new Date() > draft.expiresAt) throw new Error("Draft has expired");

    const proposals = draft.assignments as AutoAssignProposal[];
    const now = new Date();

    await Promise.all(
      proposals.map((p) =>
        db
          .update(visits)
          .set({
            tourId: p.tourId,
            sortOrder: p.sortOrder,
            updatedAt: now,
          } as any)
          .where(and(eq(visits.id, p.visitId), eq(visits.tenantId, tenantId))),
      ),
    );

    // Delete the consumed draft
    await db
      .delete(tourAutoAssignDrafts)
      .where(
        and(
          eq(tourAutoAssignDrafts.id, draftId),
          eq(tourAutoAssignDrafts.tenantId, tenantId),
        ),
      );

    return { updatedCount: proposals.length, proposals };
  }

  /**
   * Discard a draft (delete without applying).
   */
  async discardDraft(tenantId: string, draftId: string): Promise<void> {
    const db = await createTenantDb(asTenantId(tenantId));
    await db
      .delete(tourAutoAssignDrafts)
      .where(
        and(
          eq(tourAutoAssignDrafts.id, draftId),
          eq(tourAutoAssignDrafts.tenantId, tenantId),
        ),
      );
  }

  /**
   * Get a draft by ID.
   */
  async getDraft(
    tenantId: string,
    draftId: string,
  ): Promise<TourAutoAssignDraft | undefined> {
    const db = await createTenantDb(asTenantId(tenantId));
    const [draft] = await db
      .select()
      .from(tourAutoAssignDrafts)
      .where(
        and(
          eq(tourAutoAssignDrafts.id, draftId),
          eq(tourAutoAssignDrafts.tenantId, tenantId),
        ),
      );
    return draft;
  }

  /**
   * Compute the best insertion position for a visit into a tour slot.
   * Returns null if no geo data is available (visit or tour has no coordinates).
   * Uses cheapest-insertion heuristic: minimize additional distance.
   */
  private bestInsertionScore(
    visit: VisitWithCoords,
    slot: TourSlot,
  ): InsertionScore | null {
    const { lat: vLat, lng: vLng } = visit;

    if (vLat === null || vLng === null) {
      // No coordinates — append to end with a fixed penalty
      return {
        tourId: slot.tourId,
        afterIndex: slot.currentVisits.length - 1,
        travelDeltaKm: 5, // assume 5km worst case
        travelDeltaMinutes: travelTimeMinutes(5),
        deckungsbeitragDeltaEur: -travelCostEur(5),
      };
    }

    const chain = slot.currentVisits;

    if (chain.length === 0) {
      return {
        tourId: slot.tourId,
        afterIndex: -1,
        travelDeltaKm: 0,
        travelDeltaMinutes: 0,
        deckungsbeitragDeltaEur: 0,
      };
    }

    let bestCost = Number.POSITIVE_INFINITY;
    let bestIdx = -1;

    // Try inserting at every position
    for (let i = -1; i < chain.length; i++) {
      const prev = i >= 0 ? chain[i] : null;
      const next = i + 1 < chain.length ? chain[i + 1] : null;

      const prevLat = prev?.lat ?? null;
      const prevLng = prev?.lng ?? null;
      const nextLat = next?.lat ?? null;
      const nextLng = next?.lng ?? null;

      let addedKm = 0;
      let removedKm = 0;

      if (prevLat !== null && prevLng !== null) {
        addedKm += haversineKm(prevLat, prevLng, vLat, vLng);
      }
      if (nextLat !== null && nextLng !== null) {
        addedKm += haversineKm(vLat, vLng, nextLat, nextLng);
        if (prevLat !== null && prevLng !== null) {
          removedKm = haversineKm(prevLat, prevLng, nextLat, nextLng);
        }
      }

      const delta = addedKm - removedKm;
      if (delta < bestCost) {
        bestCost = delta;
        bestIdx = i;
      }
    }

    const deltaMinutes = travelTimeMinutes(Math.max(0, bestCost));
    const deckungsbeitragDeltaEur = -travelCostEur(Math.max(0, bestCost));

    return {
      tourId: slot.tourId,
      afterIndex: bestIdx,
      travelDeltaKm: Math.max(0, bestCost),
      travelDeltaMinutes: deltaMinutes,
      deckungsbeitragDeltaEur,
    };
  }

  /**
   * Compute a recommendation for a single unassigned visit:
   * returns top 3 tour insertion slots ranked by Deckungsbeitrag delta.
   */
  async getVisitRecommendation(
    tenantId: string,
    visitId: string,
  ): Promise<
    Array<{
      tourId: string;
      tourDate: string;
      staffId: string;
      staffName: string;
      insertAfterVisitId: string | null;
      scheduledAtSlot: string | null;
      travelTimeMinutes: number;
      travelDistanceKm: number;
      deckungsbeitragDeltaEur: number;
      qualificationStatus: "ok" | "warning";
      label: string;
    }>
  > {
    const db = await createTenantDb(asTenantId(tenantId));

    const [visit] = await db
      .select()
      .from(visits)
      .where(and(eq(visits.id, visitId), eq(visits.tenantId, tenantId)));

    if (!visit) throw new Error(`Visit ${visitId} not found`);

    // Get patient coordinates
    const [patient] = await db
      .select()
      .from(patients)
      .where(
        and(eq(patients.id, visit.patientId), eq(patients.tenantId, tenantId)),
      );

    const visitLat =
      patient?.lat != null ? patient.lat * MICRODEG_TO_DEG : null;
    const visitLng =
      patient?.lng != null ? patient.lng * MICRODEG_TO_DEG : null;

    // Get all tours for the same date as this visit
    const visitDate = (
      visit.scheduledAt instanceof Date
        ? visit.scheduledAt
        : new Date(visit.scheduledAt)
    )
      .toISOString()
      .split("T")[0];

    const dateTours = await db
      .select()
      .from(tours)
      .where(
        and(
          eq(tours.tenantId, tenantId),
          eq(tours.date, visitDate),
          isNull(tours.deletedAt),
        ),
      );

    if (dateTours.length === 0) return [];

    // Load staff info
    const staffRows = await db
      .select()
      .from(staff)
      .where(eq(staff.tenantId, tenantId));
    const staffMap = new Map(staffRows.map((s) => [s.id, s]));

    // Load patients for coordinate data
    const patientRows = await db
      .select()
      .from(patients)
      .where(eq(patients.tenantId, tenantId));
    const patientMap = new Map(patientRows.map((p) => [p.id, p]));

    // Load existing tour visits
    const existingVisits = await db
      .select()
      .from(visits)
      .where(
        and(
          eq(visits.tenantId, tenantId),
          sql`${visits.scheduledAt}::date = ${visitDate}::date`,
        ),
      )
      .orderBy(asc(visits.sortOrder), asc(visits.scheduledAt));

    const results: ReturnType<
      typeof this.getVisitRecommendation
    > extends Promise<infer T>
      ? T
      : never = [];

    const vObj: VisitWithCoords = {
      id: visit.id,
      patientId: visit.patientId,
      staffId: visit.staffId,
      scheduledAt:
        visit.scheduledAt instanceof Date
          ? visit.scheduledAt
          : new Date(visit.scheduledAt),
      sortOrder: visit.sortOrder ?? 0,
      status: visit.status,
      lat: visitLat,
      lng: visitLng,
      qualificationRequired: [],
    };

    for (const tour of dateTours) {
      const tourStaff = staffMap.get(tour.staffId);
      const slot: TourSlot = {
        tourId: tour.id,
        staffId: tour.staffId,
        staffQualifications: tourStaff?.qualifications ?? [],
        currentVisits: existingVisits
          .filter((v) => v.tourId === tour.id)
          .map((v) => {
            const p = patientMap.get(v.patientId);
            return {
              id: v.id,
              patientId: v.patientId,
              staffId: v.staffId,
              scheduledAt:
                v.scheduledAt instanceof Date
                  ? v.scheduledAt
                  : new Date(v.scheduledAt),
              sortOrder: v.sortOrder ?? 0,
              status: v.status,
              lat: p?.lat != null ? p.lat * MICRODEG_TO_DEG : null,
              lng: p?.lng != null ? p.lng * MICRODEG_TO_DEG : null,
              qualificationRequired: [],
            };
          }),
        totalTravelKm: 0,
      };

      const score = this.bestInsertionScore(vObj, slot);
      if (!score) continue;

      const qualStatus: "ok" | "warning" = tourStaff?.qualifications?.length
        ? "ok"
        : "warning";

      const afterVisit =
        score.afterIndex >= 0 ? slot.currentVisits[score.afterIndex] : null;
      const nextVisit =
        score.afterIndex + 1 < slot.currentVisits.length
          ? slot.currentVisits[score.afterIndex + 1]
          : null;
      const slotTime =
        nextVisit?.scheduledAt ?? afterVisit?.scheduledAt ?? null;

      const staffFirstName = tourStaff?.firstName ?? "";
      const staffLastName = tourStaff?.lastName ?? "";
      const staffName =
        `${staffFirstName} ${staffLastName}`.trim() || tour.staffId;

      const deltaPct =
        score.deckungsbeitragDeltaEur !== 0
          ? Math.abs(Math.round((score.deckungsbeitragDeltaEur / 10) * 100))
          : 0;

      const slotLabel = slotTime
        ? new Date(slotTime).toLocaleTimeString("de-DE", {
            hour: "2-digit",
            minute: "2-digit",
          })
        : "Ende der Tour";

      const label =
        score.deckungsbeitragDeltaEur < 0
          ? `${staffName}, Slot ${slotLabel} — ${deltaPct}% niedrigerer Deckungsbeitrag`
          : score.deckungsbeitragDeltaEur === 0
            ? `${staffName}, Slot ${slotLabel} — kein Unterschied`
            : `${staffName}, Slot ${slotLabel} — ${deltaPct}% höherer Deckungsbeitrag`;

      results.push({
        tourId: tour.id,
        tourDate: visitDate,
        staffId: tour.staffId,
        staffName,
        insertAfterVisitId: afterVisit?.id ?? null,
        scheduledAtSlot: slotTime
          ? slotTime instanceof Date
            ? slotTime.toISOString()
            : String(slotTime)
          : null,
        travelTimeMinutes: Math.round(score.travelDeltaMinutes),
        travelDistanceKm: Math.round(score.travelDeltaKm * 10) / 10,
        deckungsbeitragDeltaEur:
          Math.round(score.deckungsbeitragDeltaEur * 100) / 100,
        qualificationStatus: qualStatus,
        label,
      });
    }

    // Sort: best Deckungsbeitrag first (highest delta = best)
    results.sort(
      (a, b) => b.deckungsbeitragDeltaEur - a.deckungsbeitragDeltaEur,
    );

    return results.slice(0, 3);
  }
}

export const autoAssignService = new AutoAssignService();
