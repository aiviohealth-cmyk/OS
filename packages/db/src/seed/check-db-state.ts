import { db } from "../client.js";
import { sql } from "drizzle-orm";

async function main() {
  const r = await db.execute(sql`SELECT count(*) as total FROM doctors_directory`);
  console.log("Total:", JSON.stringify(r[0]));

  const leer = await db.execute(
    sql`SELECT count(*) as c FROM doctors_directory WHERE city ILIKE ${"%leer%"} OR postal_code LIKE ${"267%"}`
  );
  console.log("Leer area:", JSON.stringify(leer[0]));

  const withTitel = await db.execute(
    sql`SELECT count(*) as c FROM doctors_directory WHERE titel IS NOT NULL AND titel != ''`
  );
  console.log("With titel:", JSON.stringify(withTitel[0]));

  const withBL = await db.execute(
    sql`SELECT count(*) as c FROM doctors_directory WHERE bundesland IS NOT NULL AND bundesland != ''`
  );
  console.log("With bundesland:", JSON.stringify(withBL[0]));
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
