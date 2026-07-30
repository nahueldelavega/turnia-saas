ALTER TABLE "professionals"
  ADD COLUMN IF NOT EXISTS "plan" text DEFAULT 'pro' NOT NULL,
  ADD COLUMN IF NOT EXISTS "sub_status" text DEFAULT 'trial' NOT NULL,
  ADD COLUMN IF NOT EXISTS "price_cents" integer DEFAULT 0 NOT NULL,
  ADD COLUMN IF NOT EXISTS "renews_at" text,
  ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
