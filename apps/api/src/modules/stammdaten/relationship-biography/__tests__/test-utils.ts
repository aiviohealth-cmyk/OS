import type { FastifyInstance } from "fastify";
import { build } from "../../../../app.js";
import { db, relationshipBiography, tenants, patients, kostentraeger, eq } from "@aivio/db";

let testTenantId: string | null = null;
let testClientId: string | null = null;

export const createTestServer = async (): Promise<
  FastifyInstance & { testTenantId: string; testClientId: string; authToken: string }
> => {
  const server = await build();
  await server.ready();

  // Seed a test tenant with active subscription to pass requireActiveBilling
  const [tenant] = await db
    .insert(tenants)
    .values({
      name: "Test RelBio Tenant",
      slug: `test-relbio-ci-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      bundesland: "NRW",
      subscriptionStatus: "active",
    })
    .returning();

  testTenantId = tenant!.id;

  const [kt] = await db
    .insert(kostentraeger)
    .values({ tenantId: testTenantId, name: "Test AOK", type: "pflegekasse" })
    .returning();

  const [patient] = await db
    .insert(patients)
    .values({
      tenantId: testTenantId,
      firstName: "Test",
      lastName: "Patient",
      dateOfBirth: "1960-01-01",
      pflegeGrad: "pg2",
      kostentraegerId: kt!.id,
      street: "Teststraße",
      houseNumber: "1",
      postalCode: "12345",
      city: "Teststadt",
    })
    .returning();

  testClientId = patient!.id;

  const authToken = server.jwt.sign({ tenantId: testTenantId, sub: "test-user" });

  return Object.assign(server, { testTenantId, testClientId, authToken });
};

export const clearDatabase = async () => {
  await db.delete(relationshipBiography);
  if (testTenantId) {
    await db.delete(tenants).where(eq(tenants.id, testTenantId));
    testTenantId = null;
    testClientId = null;
  }
};
