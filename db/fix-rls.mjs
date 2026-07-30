import postgres from "postgres";
import { readFileSync } from "node:fs";

// Cargar DIRECT_URL desde .env.local sin dependencias extra
const env = Object.fromEntries(
  readFileSync(new URL("../.env.local", import.meta.url), "utf8")
    .split("\n")
    .filter((l) => l && !l.trimStart().startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
    })
);

const url = env.DATABASE_URL || env.DIRECT_URL;
const sql = postgres(url, { prepare: false });

try {
  console.log("== Estado ANTES ==");
  const before = await sql`
    SELECT tablename, rowsecurity
    FROM pg_tables
    WHERE schemaname = 'public'
    ORDER BY tablename`;
  console.table(before);

  const toFix = before.filter((t) => !t.rowsecurity).map((t) => t.tablename);
  if (toFix.length === 0) {
    console.log("Nada que corregir: todas las tablas ya tienen RLS.");
  } else {
    for (const t of toFix) {
      // t proviene de pg_tables (no de input externo). Validación extra por las dudas.
      if (!/^[a-z_][a-z0-9_]*$/i.test(t)) throw new Error(`nombre inválido: ${t}`);
      await sql.unsafe(`ALTER TABLE public."${t}" ENABLE ROW LEVEL SECURITY`);
      console.log(`RLS activado en public.${t}`);
    }
  }

  console.log("== Estado DESPUÉS ==");
  const after = await sql`
    SELECT tablename, rowsecurity,
      (SELECT count(*) FROM pg_policies p WHERE p.schemaname='public' AND p.tablename=t.tablename) AS policies
    FROM pg_tables t
    WHERE schemaname = 'public'
    ORDER BY tablename`;
  console.table(after);
} catch (e) {
  console.error("ERROR:", e.message);
  process.exitCode = 1;
} finally {
  await sql.end();
}
