import { randomUUID } from "node:crypto";
import { db, tenants, onboardingSessions, eq, asTenantId } from "@aivio/db";
import { seedDemoTenant, buildDemoTenantSlug } from "./demo-seed.service.js";

export interface ProvisionResult {
  tenantId: string;
  slug: string;
  adminEmail: string;
  adminPassword: string;
}

export async function provisionDemoTenant(
  sessionId: string,
): Promise<ProvisionResult> {
  const sessions = await db
    .select()
    .from(onboardingSessions)
    .where(eq(onboardingSessions.id, sessionId))
    .limit(1);

  const session = sessions[0];
  if (!session) throw new Error("Onboarding session not found");
  if (session.status !== "pending")
    throw new Error("Session already provisioned");
  if (new Date() > session.expiresAt) throw new Error("Session expired");

  const tenantId = randomUUID();
  const slug = buildDemoTenantSlug(session.name);
  const demoExpiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
  const adminPassword = `Demo${randomUUID().split("-")[0]!.toUpperCase()}!`;

  await db.insert(tenants).values({
    id: tenantId,
    name: session.name,
    slug,
    bundesland: "NRW",
    active: true,
    type: "demo" as any,
    demoExpiresAt,
  } as any);

  await db
    .update(onboardingSessions)
    .set({
      status: "demo_provisioned",
      tenantId,
      updatedAt: new Date(),
    } as any)
    .where(eq(onboardingSessions.id, sessionId));

  // Seed async — don't block the response
  seedDemoTenant({
    tenantId,
    tenantName: session.name,
    adminEmail: session.email,
    adminPassword,
  }).catch((err) => {
    console.error(`[onboarding] seed failed for tenant ${tenantId}:`, err);
  });

  return {
    tenantId,
    slug,
    adminEmail: session.email,
    adminPassword,
  };
}
