import { readFileSync, readdirSync } from "node:fs";
import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL no está definida.");

const sql = postgres(url, { prepare: false, max: 1 });
const dir = "./db/migrations";
const files = readdirSync(dir)
  .filter((f) => f.endsWith(".sql"))
  .sort();

for (const f of files) {
  const content = readFileSync(`${dir}/${f}`, "utf8");
  const statements = content
    .split("--> statement-breakpoint")
    .map((s) => s.trim())
    .filter(Boolean);
  for (const st of statements) {
    await sql.unsafe(st);
  }
  console.log("aplicado:", f);
}

await sql.end();
console.log("✅ Migraciones aplicadas en Supabase.");
