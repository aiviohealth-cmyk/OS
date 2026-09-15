process.env["OPENAPI_UI"] = "false";
process.env["NODE_ENV"] = "production";
process.env["DATABASE_URL"] = process.env["DATABASE_URL"] ?? "postgresql://localhost:5432/dummy";
process.env["JWT_SECRET"] = "openapi-generate-secret";

const { writeFileSync } = await import("node:fs");
const { resolve } = await import("node:path");
const { build } = await import("../app.js");

async function main() {
  const app = await build({ jwtSecret: "openapi-generate-secret" });

  const outDir =
    process.env["OPENAPI_OUTPUT_DIR"] ?? resolve(import.meta.dirname ?? process.cwd(), "../..");
  const openapiPath = resolve(outDir, "openapi.json");

  await app.ready();
  const spec = app.swagger();
  writeFileSync(openapiPath, JSON.stringify(spec, null, 2), "utf-8");

  console.log(`OpenAPI spec written to ${openapiPath}`);

  // Exit immediately — do not call app.close() because background pollers
  // (e.g. eLNW tenants) will crash without a DB connection.
  process.exit(0);
}

main().catch((err) => {
  console.error("Failed to generate OpenAPI spec:", err);
  process.exit(1);
});
