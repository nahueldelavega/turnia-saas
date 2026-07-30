ALTER TABLE "professionals"
  ADD COLUMN IF NOT EXISTS "availability" jsonb,
  ADD COLUMN IF NOT EXISTS "contact_phone" text,
  ADD COLUMN IF NOT EXISTS "address" text,
  ADD COLUMN IF NOT EXISTS "about" text;
--> statement-breakpoint
-- Backfill: derivar disponibilidad lun-vie desde open_hour/close_hour para
-- filas que todavía no la tengan cargada.
UPDATE "professionals"
SET "availability" = jsonb_build_object(
  '1', jsonb_build_array(jsonb_build_object('start', lpad(open_hour::text, 2, '0') || ':00', 'end', lpad(close_hour::text, 2, '0') || ':00')),
  '2', jsonb_build_array(jsonb_build_object('start', lpad(open_hour::text, 2, '0') || ':00', 'end', lpad(close_hour::text, 2, '0') || ':00')),
  '3', jsonb_build_array(jsonb_build_object('start', lpad(open_hour::text, 2, '0') || ':00', 'end', lpad(close_hour::text, 2, '0') || ':00')),
  '4', jsonb_build_array(jsonb_build_object('start', lpad(open_hour::text, 2, '0') || ':00', 'end', lpad(close_hour::text, 2, '0') || ':00')),
  '5', jsonb_build_array(jsonb_build_object('start', lpad(open_hour::text, 2, '0') || ':00', 'end', lpad(close_hour::text, 2, '0') || ':00'))
)
WHERE "availability" IS NULL;
