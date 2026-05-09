import { randomUUID } from "node:crypto";
import { scryptSync, randomBytes } from "node:crypto";
import {
  db,
  createReleasableTenantDb,
  tenants,
  users,
  onboardingSessions,
  sepaMandates,
  eq,
  asTenantId,
} from "@aivio/db";
import { sendProductionReadyEmail } from "../../../lib/mailer.js";
import { cancelSepaMandate } from "./sepa.service.js";

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${hash}`;
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export interface ProductionProvisionResult {
  tenantId: string;
  userId: string;
  adminEmail: string;
  adminPassword: string;
}

export async function provisionProductionTenant(
  sessionId: string,
): Promise<ProductionProvisionResult> {
  const sessions = await db
    .select()
    .from(onboardingSessions)
    .where(eq(onboardingSessions.id, sessionId))
    .limit(1);

  const session = sessions[0];
  if (!session) throw new Error("Session not found");
  if (session.status === "production_provisioned")
    throw new Error("Already provisioned");

  const validStatuses = ["sepa_pending", "demo_provisioned", "pending"];
  if (!validStatuses.includes(session.status)) {
    throw new Error(`Cannot provision from status: ${session.status}`);
  }

  const mandateRows = await db
    .select()
    .from(sepaMandates)
    .where(eq(sepaMandates.sessionId, sessionId))
    .limit(1);
  const mandate = mandateRows[0];

  // Mark provisioning in progress to prevent double-run
  await db
    .update(onboardingSessions)
    .set({ status: "production_provisioning", updatedAt: new Date() } as any)
    .where(eq(onboardingSessions.id, sessionId));

  let tenantId: string;
  let userId: string;
  const adminPassword = `Aivio${randomUUID().split("-")[0]!.toUpperCase()}!`;

  try {
    tenantId = randomUUID();
    const baseSlug = slugify(session.name);
    const slug = `${baseSlug}-${tenantId.split("-")[0]}`;

    await db.insert(tenants).values({
      id: tenantId,
      name: session.name,
      slug,
      bundesland: "NRW",
      active: true,
      type: "production" as any,
    } as any);

    // Create admin user under the new production tenant
    const { db: tdb } = createReleasableTenantDb(asTenantId(tenantId));
    const userRows = await tdb
      .insert(users)
      .values({
        tenantId,
        email: session.email,
        passwordHash: hashPassword(adminPassword),
        firstName: session.name,
        lastName: "",
        role: "admin",
      } as any)
      .returning({ id: users.id });

    userId = userRows[0]!.id;

    await db
      .update(onboardingSessions)
      .set({
        status: "production_provisioned",
        tenantId,
        updatedAt: new Date(),
      } as any)
      .where(eq(onboardingSessions.id, sessionId));
  } catch (err) {
    // Rollback: cancel the SEPA mandate so the user can try again with a new mandate
    if (mandate) {
      cancelSepaMandate(
        mandate.stripeSetupIntentId,
        "provisioning_failed",
      ).catch(() => {});
    }
    // Reset session status
    await db
      .update(onboardingSessions)
      .set({ status: "sepa_pending", updatedAt: new Date() } as any)
      .where(eq(onboardingSessions.id, sessionId));
    throw err;
  }

  // Fire-and-forget confirmation email — don't block returning the token
  const appUrl = process.env["APP_URL"] ?? "https://app.aivio.health";
  sendProductionReadyEmail({
    to: session.email,
    name: session.name,
    loginUrl: `${appUrl}/login`,
    adminPassword,
  }).catch((err) => {
    console.error(
      `[onboarding] confirmation email failed for ${session.email}:`,
      err,
    );
  });

  return { tenantId, userId, adminEmail: session.email, adminPassword };
}
