import type { Config } from "drizzle-kit";

// Migraciones por la conexión directa (5432). Pasar DIRECT_URL en el entorno.
export default {
  schema: "./db/schema.ts",
  out: "./db/migrations",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? "",
  },
} satisfies Config;
