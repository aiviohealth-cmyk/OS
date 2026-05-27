import { asTenantId, createTenantDb, db, eq, tenants, trips, users } from "@aivio/db";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { tripsService } from "../services/trips";

let TEST_TENANT_ID: string;
let TEST_USER_ID: string;

describe("TripsService", () => {
  beforeAll(async () => {
    const [tenant] = await db
      .insert(tenants)
      .values({
        name: "Test Pflegedienst Trips",
        slug: `test-trips-${Date.now()}`,
        bundesland: "NRW",
      })
      .returning();
    TEST_TENANT_ID = tenant!.id;

    const tenantDb = await createTenantDb(asTenantId(TEST_TENANT_ID));
    const [user] = await tenantDb
      .insert(users)
      .values({
        tenantId: TEST_TENANT_ID,
        firstName: "Test",
        lastName: "Fahrer",
        passwordHash: "not-a-real-hash",
        role: "caregiver",
      })
      .returning();
    TEST_USER_ID = user!.id;
  });

  afterAll(async () => {
    await db.delete(tenants).where(eq(tenants.id, TEST_TENANT_ID));
  });

  beforeEach(async () => {
    const tenantDb = await createTenantDb(asTenantId(TEST_TENANT_ID));
    await tenantDb.delete(trips).where(eq(trips.tenantId, TEST_TENANT_ID));
  });

  it("should create a trip", async () => {
    const trip = await tripsService.createTrip(TEST_TENANT_ID, {
      fahrerId: TEST_USER_ID,
      datum: "2026-05-17",
      kmStart: 10000,
      kmEnd: 10050,
      startOrt: "Berlin",
      zielOrt: "München",
      reisezweck: "Kundenbesuch",
    });

    expect(trip).toBeDefined();
    expect(trip.fahrerId).toBe(TEST_USER_ID);
    expect(trip.datum).toBe("2026-05-17");
    expect(trip.kmStart).toBe(10000);
    expect(trip.kmEnd).toBe(10050);
    expect(trip.startOrt).toBe("Berlin");
    expect(trip.zielOrt).toBe("München");
    expect(trip.reisezweck).toBe("Kundenbesuch");
  });

  it("should get a trip by id", async () => {
    const createdTrip = await tripsService.createTrip(TEST_TENANT_ID, {
      fahrerId: TEST_USER_ID,
      datum: "2026-05-17",
      kmStart: 10000,
      kmEnd: 10050,
      startOrt: "Berlin",
      zielOrt: "München",
      reisezweck: "Kundenbesuch",
    });
    const retrievedTrip = await tripsService.getTrip(TEST_TENANT_ID, createdTrip.id);

    expect(retrievedTrip).toBeDefined();
    expect(retrievedTrip?.id).toBe(createdTrip.id);
  });

  it("should return undefined for non-existent trip", async () => {
    const trip = await tripsService.getTrip(TEST_TENANT_ID, "non-existent-id");
    expect(trip).toBeUndefined();
  });

  it("should list trips with filters", async () => {
    const [user2] = await (await createTenantDb(asTenantId(TEST_TENANT_ID)))
      .insert(users)
      .values({
        tenantId: TEST_TENANT_ID,
        firstName: "Second",
        lastName: "Fahrer",
        passwordHash: "not-a-real-hash",
        role: "caregiver",
      })
      .returning();

    await tripsService.createTrip(TEST_TENANT_ID, {
      fahrerId: TEST_USER_ID,
      datum: "2026-05-17",
      kmStart: 10000,
      kmEnd: 10050,
      startOrt: "Berlin",
      zielOrt: "München",
      reisezweck: "Kundenbesuch",
    });

    const trip2 = await tripsService.createTrip(TEST_TENANT_ID, {
      fahrerId: user2!.id,
      datum: "2026-05-18",
      kmStart: 20000,
      kmEnd: 20100,
      startOrt: "Hamburg",
      zielOrt: "Köln",
      reisezweck: "Schulung",
    });

    const allTrips = await tripsService.listTrips(TEST_TENANT_ID);
    expect(allTrips.length).toBeGreaterThanOrEqual(2);

    const filteredTrips = await tripsService.listTrips(TEST_TENANT_ID, {
      fahrerId: user2!.id,
    });
    expect(filteredTrips).toHaveLength(1);
    expect(filteredTrips[0].id).toBe(trip2.id);
  });

  it("should update a trip", async () => {
    const trip = await tripsService.createTrip(TEST_TENANT_ID, {
      fahrerId: TEST_USER_ID,
      datum: "2026-05-17",
      kmStart: 10000,
      kmEnd: 10050,
      startOrt: "Berlin",
      zielOrt: "München",
      reisezweck: "Kundenbesuch",
    });
    const updatedTrip = await tripsService.updateTrip(TEST_TENANT_ID, trip.id, {
      kmEnd: 10075,
    });

    expect(updatedTrip.kmEnd).toBe(10075);
  });

  it("should delete a trip", async () => {
    const trip = await tripsService.createTrip(TEST_TENANT_ID, {
      fahrerId: TEST_USER_ID,
      datum: "2026-05-17",
      kmStart: 10000,
      kmEnd: 10050,
      startOrt: "Berlin",
      zielOrt: "München",
      reisezweck: "Kundenbesuch",
    });
    const deletedTrip = await tripsService.deleteTrip(TEST_TENANT_ID, trip.id);

    expect(deletedTrip).toBeDefined();
    expect(deletedTrip.id).toBe(trip.id);

    const retrievedTrip = await tripsService.getTrip(TEST_TENANT_ID, trip.id);
    expect(retrievedTrip).toBeUndefined();
  });

  it("should throw error when updating non-existent trip", async () => {
    await expect(
      tripsService.updateTrip(TEST_TENANT_ID, "non-existent-id", {
        kmEnd: 10075,
      })
    ).rejects.toThrow("not found");
  });

  it("should throw error when deleting non-existent trip", async () => {
    await expect(tripsService.deleteTrip(TEST_TENANT_ID, "non-existent-id")).rejects.toThrow(
      "not found"
    );
  });
});
