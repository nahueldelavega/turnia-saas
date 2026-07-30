import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error("DATABASE_URL no está definida (Supabase Postgres).");
}

// El Transaction pooler de Supabase (6543) no soporta prepared statements:
// hay que pasar prepare:false.
const client = postgres(url, { prepare: false });

export const db = drizzle(client, { schema });
