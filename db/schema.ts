import { pgTable, text, integer, timestamp, jsonb } from "drizzle-orm/pg-core";

// Una franja horaria dentro de un día. Horas en formato "HH:MM" (24h).
export type TimeRange = { start: string; end: string };
// Disponibilidad semanal: por día de semana (0=Dom .. 6=Sáb), una lista de
// franjas. Día ausente o lista vacía = cerrado ese día.
export type WeeklyAvailability = Record<string, TimeRange[]>;

// Cada profesional / centro = un "tenant". `ownerId` lo vincula con el usuario
// de Supabase Auth (auth.users.id) que es dueño de ese tenant.
export const professionals = pgTable("professionals", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id"),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  vertical: text("vertical", { enum: ["kine", "estetica"] }).notNull(),
  openHour: integer("open_hour").notNull().default(9),
  closeHour: integer("close_hour").notNull().default(18),
  // Disponibilidad por día con múltiples franjas. Si es null, se usa el
  // fallback openHour/closeHour (lun-vie) en lib/availability.ts.
  availability: jsonb("availability").$type<WeeklyAvailability>(),
  // Perfil público de contacto/ubicación (opcionales).
  contactPhone: text("contact_phone"),
  address: text("address"),
  about: text("about"),
  // Suscripción del profesional a Turnia (la administra el super-admin).
  plan: text("plan", { enum: ["free", "pro"] })
    .notNull()
    .default("pro"),
  subStatus: text("sub_status", {
    enum: ["trial", "activa", "pausada", "cancelada"],
  })
    .notNull()
    .default("trial"),
  priceCents: integer("price_cents").notNull().default(0),
  renewsAt: text("renews_at"), // ISO 8601
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const services = pgTable("services", {
  id: text("id").primaryKey(),
  professionalId: text("professional_id")
    .notNull()
    .references(() => professionals.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  durationMin: integer("duration_min").notNull().default(45),
  priceCents: integer("price_cents").notNull().default(0),
  sessionsCount: integer("sessions_count").notNull().default(1),
});

export const appointments = pgTable("appointments", {
  id: text("id").primaryKey(),
  professionalId: text("professional_id")
    .notNull()
    .references(() => professionals.id, { onDelete: "cascade" }),
  serviceId: text("service_id")
    .notNull()
    .references(() => services.id),
  patientName: text("patient_name").notNull(),
  patientPhone: text("patient_phone").notNull(),
  startsAt: text("starts_at").notNull(), // ISO 8601
  status: text("status", {
    enum: ["reservado", "confirmado", "cancelado", "completado", "reprogramado"],
  })
    .notNull()
    .default("reservado"),
  sessionNumber: integer("session_number").notNull().default(1),
  treatmentNotes: text("treatment_notes"),
  nextSteps: text("next_steps"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// Lista de espera para recupero de cancelaciones: pacientes que quieren un turno
// y esperan que se libere un lugar. Cuando un turno se cancela, el profesional
// (o, a futuro, la automatización por WhatsApp) puede ofrecer el hueco a esta
// lista. `convertedAppointmentId` guarda el turno creado al recuperar (métricas).
export const waitlist = pgTable("waitlist", {
  id: text("id").primaryKey(),
  professionalId: text("professional_id")
    .notNull()
    .references(() => professionals.id, { onDelete: "cascade" }),
  patientName: text("patient_name").notNull(),
  patientPhone: text("patient_phone").notNull(),
  // Servicio deseado (opcional) y preferencias de horario en texto libre.
  serviceId: text("service_id").references(() => services.id),
  note: text("note"),
  status: text("status", {
    enum: ["esperando", "convertido", "descartado"],
  })
    .notNull()
    .default("esperando"),
  convertedAppointmentId: text("converted_appointment_id"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type Professional = typeof professionals.$inferSelect;
export type Service = typeof services.$inferSelect;
export type Appointment = typeof appointments.$inferSelect;
export type WaitlistEntry = typeof waitlist.$inferSelect;
