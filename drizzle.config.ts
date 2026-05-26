import { defineConfig } from "drizzle-kit";

export default defineConfig({
  out: "./packages/db/migrations",
  schema: "./packages/db/src/schema",
  dialect: "postgresql",
  dbCredentials: {
    host: "localhost",
    port: 5432,
    user: "postgres",
    password: "postgres",
    database: "aivio_dev",
  },
});
