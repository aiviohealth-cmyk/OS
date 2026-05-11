import { scryptSync, randomBytes } from "node:crypto";
import { db } from "../src/client.js";
import { tenants, users } from "../src/schema/index.js";
import { eq } from "drizzle-orm";

const TENANT_ID = "sonnenschein-demo-001";
const DEMO_EMAIL = "board@sonnenschein.pflege";
const DEMO_PASSWORD = "Sonnenschein2026!";

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${hash}`;
}

async function seedBoardDemo() {
  console.log("🌱 Seeding board demo user...");

  // Ensure demo tenant exists (same as stammdaten seed — onConflictDoNothing is safe)
  await db
    .insert(tenants)
    .values({
      id: TENANT_ID,
      name: "Test Pflegedienst",
      slug: "test-pflegedienst",
      bundesland: "NRW",
      ikNummer: "123456789",
    })
    .onConflictDoNothing();

  // Check if board user already exists
  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, DEMO_EMAIL))
    .limit(1);

  if (existing.length > 0) {
    console.log(`  → Board user ${DEMO_EMAIL} already exists, skipping.`);
    return;
  }

  await db.insert(users).values({
    tenantId: TENANT_ID,
    email: DEMO_EMAIL,
    passwordHash: hashPassword(DEMO_PASSWORD),
    firstName: "Demo",
    lastName: "Board",
    role: "admin",
    active: true,
  });

  console.log("✅ Board demo user created:");
  console.log(`   Email:    ${DEMO_EMAIL}`);
  console.log(`   Password: ${DEMO_PASSWORD}`);
  console.log(`   Role:     admin`);
  console.log(`   Tenant:   ${TENANT_ID}`);
}

seedBoardDemo().catch((err) => {
  console.error("❌ Board demo seed failed:", err);
  process.exit(1);
});
