import { seedDemoTenantData } from "../src/modules/stammdaten/services/demo-seed.service";

async function main() {
  const tenantId = process.env["DEMO_TENANT_ID"] || "demo-tenant-001";
  console.log(`🌱 Seeding demo data for tenant: ${tenantId}`);
  
  try {
    await seedDemoTenantData(tenantId);
    console.log("✅ Demo data seeded successfully");
    process.exit(0);
  } catch (error) {
    console.error("❌ Error seeding demo data:", error);
    process.exit(1);
  }
}

main