CREATE TABLE "appointments" (
	"id" text PRIMARY KEY NOT NULL,
	"professional_id" text NOT NULL,
	"service_id" text NOT NULL,
	"patient_name" text NOT NULL,
	"patient_phone" text NOT NULL,
	"starts_at" text NOT NULL,
	"status" text DEFAULT 'reservado' NOT NULL,
	"session_number" integer DEFAULT 1 NOT NULL,
	"treatment_notes" text,
	"next_steps" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "professionals" (
	"id" text PRIMARY KEY NOT NULL,
	"owner_id" text,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"vertical" text NOT NULL,
	"open_hour" integer DEFAULT 9 NOT NULL,
	"close_hour" integer DEFAULT 18 NOT NULL,
	CONSTRAINT "professionals_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "services" (
	"id" text PRIMARY KEY NOT NULL,
	"professional_id" text NOT NULL,
	"name" text NOT NULL,
	"duration_min" integer DEFAULT 45 NOT NULL,
	"price_cents" integer DEFAULT 0 NOT NULL,
	"sessions_count" integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_professional_id_professionals_id_fk" FOREIGN KEY ("professional_id") REFERENCES "public"."professionals"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_service_id_services_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."services"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "services" ADD CONSTRAINT "services_professional_id_professionals_id_fk" FOREIGN KEY ("professional_id") REFERENCES "public"."professionals"("id") ON DELETE cascade ON UPDATE no action;