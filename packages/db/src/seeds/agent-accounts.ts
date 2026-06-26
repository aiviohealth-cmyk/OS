import { randomBytes, scryptSync } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "../client.js";
import { tenants } from "../schema/tenants.js";
import { users } from "../schema/users.js";

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${hash}`;
}

const TENANT_SLUG = "agents-test";

const ACCOUNTS = [
  {
    email: "agent-cto@staging.orai.care",
    firstName: "CTO",
    lastName: "Agent",
    role: "admin" as const,
    password: "StagingTest2026!",
  },
  {
    email: "agent-fe@staging.orai.care",
    firstName: "Frontend",
    lastName: "Engineer",
    role: "coordinator" as const,
    password: "StagingFE2026!Orai",
  },
  {
    email: "agent-ceo@staging.orai.care",
    firstName: "CEO",
    lastName: "Agent",
    role: "admin" as const,
    password: "StagingCEO2026!Orai",
  },
  {
    email: "agent-gd@staging.orai.care",
    firstName: "Graphic",
    lastName: "Designer",
    role: "coordinator" as const,
    password: "StagingGD2026!Orai",
  },
  {
    email: "agent-ux@staging.orai.care",
    firstName: "UX",
    lastName: "Designer",
    role: "coordinator" as const,
    password: "StagingUX2026!Orai",
  },
];

async function main() {
  const tenantRows = await db.select().from(tenants).where(eq(tenants.slug, TENANT_SLUG)).limit(1);

  if (tenantRows.length === 0) {
    console.error(`ERROR: Tenant '${TENANT_SLUG}' not found`);
    process.exit(1);
  }

  const tenant = tenantRows[0]!;
  console.log(`Found tenant: ${tenant.id}`);

  await db
    .update(tenants)
    .set({ subscriptionStatus: "active" as const })
    .where(eq(tenants.id, tenant.id));
  console.log("Updated subscription status to active");

  for (const acc of ACCOUNTS) {
    const passwordHash = hashPassword(acc.password);
    await db
      .insert(users)
      .values({
        id: crypto.randomUUID(),
        tenantId: tenant.id,
        email: acc.email,
        passwordHash,
        firstName: acc.firstName,
        lastName: acc.lastName,
        role: acc.role,
        active: true,
      })
      .onConflictDoUpdate({
        target: users.email,
        set: {
          passwordHash,
          tenantId: tenant.id,
          active: true,
          role: acc.role,
        },
      });
    console.log(`Created/updated user: ${acc.email}`);
  }

  console.log("Agent staging accounts seed complete!");
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
