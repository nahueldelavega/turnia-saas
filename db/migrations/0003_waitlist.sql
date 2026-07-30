-- Recupero de cancelaciones: lista de espera.
-- Idempotente (IF NOT EXISTS) para poder aplicarla suelta sin re-correr 0000.
CREATE TABLE IF NOT EXISTS "waitlist" (
  "id" text PRIMARY KEY NOT NULL,
  "professional_id" text NOT NULL,
  "patient_name" text NOT NULL,
  "patient_phone" text NOT NULL,
  "service_id" text,
  "note" text,
  "status" text NOT NULL DEFAULT 'esperando',
  "converted_appointment_id" text,
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);

DO $$ BEGIN
  ALTER TABLE "waitlist"
    ADD CONSTRAINT "waitlist_professional_id_professionals_id_fk"
    FOREIGN KEY ("professional_id") REFERENCES "professionals"("id") ON DELETE cascade;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "waitlist"
    ADD CONSTRAINT "waitlist_service_id_services_id_fk"
    FOREIGN KEY ("service_id") REFERENCES "services"("id");
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE INDEX IF NOT EXISTS "waitlist_professional_idx" ON "waitlist" ("professional_id");

-- Datos sensibles (nombre+teléfono): RLS on + 0 políticas = deny a la API pública.
-- La app accede por Drizzle (rol postgres, dueño), que ignora RLS. Ver fix-rls.mjs.
ALTER TABLE "waitlist" ENABLE ROW LEVEL SECURITY;
