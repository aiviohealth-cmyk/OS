import { randomBytes, scryptSync } from "node:crypto";
import { db } from "../client.js";
import { tenants } from "../schema/tenants.js";
import { users } from "../schema/users.js";

const TENANT_ID = "sonnenschein-demo-001";
const PASSWORD = "Sonnenschein2026!";

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${hash}`;
}

async function seedBoardDemo() {
  console.log("🌱 Seeding Board-Demo accounts for Sonnenschein Pflege...");
  console.log(`   Tenant: ${TENANT_ID}`);

  // Ensure demo tenant exists
  await db
    .insert(tenants)
    .values({
      id: TENANT_ID,
      name: "Sonnenschein Pflegedienst (Demo)",
      slug: "sonnenschein-demo",
      bundesland: "NRW",
    })
    .onConflictDoNothing();
  console.log("✅ Tenant ready");

  // Create/update the three board-demo user accounts
  const accounts = [
    {
      email: "gf@sonnenschein.pflege",
      firstName: "Gabi",
      lastName: "Fuchs",
      role: "admin" as const,
      label: "Geschäftsführung (admin)",
    },
    {
      email: "pdl@sonnenschein.pflege",
      firstName: "Petra",
      lastName: "Dietrich",
      role: "coordinator" as const,
      label: "Pflegedienstleitung (coordinator)",
    },
    {
      email: "admin@sonnenschein.pflege",
      firstName: "Anna",
      lastName: "Müller",
      role: "admin" as const,
      label: "Verwaltung (admin)",
    },
  ];

  for (const account of accounts) {
    await db
      .insert(users)
      .values({
        tenantId: TENANT_ID,
        email: account.email,
        passwordHash: hashPassword(PASSWORD),
        firstName: account.firstName,
        lastName: account.lastName,
        role: account.role,
        active: true,
      })
      .onConflictDoUpdate({
        target: users.email,
        set: {
          passwordHash: hashPassword(PASSWORD),
          role: account.role,
          active: true,
        },
      });
    console.log(`✅ ${account.label}: ${account.email}`);
  }

  console.log("\n✅ Board demo seed complete!");
  console.log(`   Tenant: ${TENANT_ID}`);
  console.log(`   Password for all accounts: ${PASSWORD}`);
  console.log("   Accounts:");
  for (const a of accounts) {
    console.log(`   - ${a.email} (${a.label})`);
  }
}

export default seedBoardDemo;

const isMainModule = import.meta.url === `file://${process.argv[1]}`;
if (isMainModule) {
  seedBoardDemo().catch((err) => {
    console.error("❌ Board demo seed failed:", err);
    process.exit(1);
  });
}
