import postgres from "postgres";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";

const { DATABASE_URL, NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } =
  process.env;

const sql = postgres(DATABASE_URL, { prepare: false, max: 1 });
const admin = createClient(NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

function weekdayAt(daysAhead, hour) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}
function pastAt(daysAgo, hour) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

// Crea el usuario de Supabase Auth (o lo encuentra si ya existe) y devuelve su id.
async function ensureUser(email, password) {
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (!error) return data.user.id;

  for (let page = 1; ; page++) {
    const { data: list } = await admin.auth.admin.listUsers({
      page,
      perPage: 1000,
    });
    const u = list.users.find((x) => x.email === email);
    if (u) return u.id;
    if (list.users.length < 1000) break;
  }
  throw new Error(`No se pudo crear/obtener ${email}: ${error.message}`);
}

await sql`delete from waitlist`;
await sql`delete from appointments`;
await sql`delete from services`;
await sql`delete from professionals`;

const kineOwner = await ensureUser("kine-demo@turnia.app", "demo1234");
const estOwner = await ensureUser("estetica-demo@turnia.app", "demo1234");
// Super-admin de Turnia (login del panel /admin). Debe estar en TURNIA_ADMIN_EMAILS.
await ensureUser("admin@turnia.app", "demo1234");

const renewsAt = (() => {
  const d = new Date();
  d.setDate(d.getDate() + 30);
  return d.toISOString();
})();

const kineId = randomUUID();
const estId = randomUUID();

// Disponibilidad por día (0=Dom..6=Sáb) con corte mañana/tarde para mostrar el
// soporte de múltiples franjas.
const kineAvailability = {
  1: [{ start: "09:00", end: "13:00" }, { start: "15:00", end: "19:00" }],
  2: [{ start: "09:00", end: "13:00" }, { start: "15:00", end: "19:00" }],
  3: [{ start: "09:00", end: "13:00" }, { start: "15:00", end: "19:00" }],
  4: [{ start: "09:00", end: "13:00" }, { start: "15:00", end: "19:00" }],
  5: [{ start: "09:00", end: "13:00" }, { start: "15:00", end: "19:00" }],
  6: [{ start: "09:00", end: "13:00" }],
};
const estAvailability = {
  2: [{ start: "10:00", end: "14:00" }, { start: "16:00", end: "20:00" }],
  3: [{ start: "10:00", end: "14:00" }, { start: "16:00", end: "20:00" }],
  4: [{ start: "10:00", end: "14:00" }, { start: "16:00", end: "20:00" }],
  5: [{ start: "10:00", end: "14:00" }, { start: "16:00", end: "20:00" }],
  6: [{ start: "10:00", end: "15:00" }],
};

await sql`insert into professionals ${sql([
  { id: kineId, owner_id: kineOwner, slug: "kine-andrade", name: "Kinesiología Andrade", vertical: "kine", open_hour: 9, close_hour: 18, availability: sql.json(kineAvailability), contact_phone: "+54 9 11 5555-0100", address: "Av. Rivadavia 5400, CABA", about: "Kinesiología y rehabilitación deportiva. Planes de tratamiento a medida y seguimiento sesión a sesión.", plan: "pro", sub_status: "activa", price_cents: 1500000, renews_at: renewsAt },
  { id: estId, owner_id: estOwner, slug: "estudio-bella", name: "Estudio Bella", vertical: "estetica", open_hour: 10, close_hour: 19, availability: sql.json(estAvailability), contact_phone: "+54 9 11 4444-0100", address: "Av. Santa Fe 2100, CABA", about: "Estética integral: tratamientos faciales y corporales en un espacio pensado para vos.", plan: "pro", sub_status: "activa", price_cents: 1500000, renews_at: renewsAt },
])}`;

const kEval = randomUUID(), kSes = randomUUID(), kPaq = randomUUID();
const eFac = randomUUID(), eMas = randomUUID(), eDepi = randomUUID();
await sql`insert into services ${sql([
  { id: kEval, professional_id: kineId, name: "Evaluación inicial", duration_min: 45, price_cents: 1000000, sessions_count: 1 },
  { id: kSes, professional_id: kineId, name: "Sesión de kinesiología", duration_min: 45, price_cents: 800000, sessions_count: 1 },
  { id: kPaq, professional_id: kineId, name: "Tratamiento (10 sesiones)", duration_min: 45, price_cents: 7000000, sessions_count: 10 },
  { id: eFac, professional_id: estId, name: "Limpieza facial profunda", duration_min: 60, price_cents: 1500000, sessions_count: 1 },
  { id: eMas, professional_id: estId, name: "Masaje descontracturante", duration_min: 45, price_cents: 1200000, sessions_count: 1 },
  { id: eDepi, professional_id: estId, name: "Pack depilación (6 sesiones)", duration_min: 45, price_cents: 6000000, sessions_count: 6 },
])}`;

// Turno "recuperado" desde la lista de espera (lo referencia una entrada
// convertida más abajo, para que el KPI de $ recuperado no sea cero).
const kRecoveredAppt = randomUUID();

const appts = [
  // --- Kinesiología ---
  { id: randomUUID(), professional_id: kineId, service_id: kSes, patient_name: "María López", patient_phone: "+54 9 11 5555-1111", starts_at: pastAt(12, 10), status: "completado", session_number: 1, treatment_notes: "Evaluación inicial: contractura lumbar por sobrecarga. Se inicia plan de movilización y elongación.", next_steps: "Elongar isquiotibiales 2 veces por día. Calor local 15 min antes." },
  { id: randomUUID(), professional_id: kineId, service_id: kSes, patient_name: "María López", patient_phone: "+54 9 11 5555-1111", starts_at: pastAt(5, 10), status: "completado", session_number: 2, treatment_notes: "Movilización articular y fortalecimiento del core. Buena respuesta, dolor referido 3/10.", next_steps: "Continuar ejercicios en casa. Evitar levantar peso esta semana." },
  { id: randomUUID(), professional_id: kineId, service_id: kSes, patient_name: "María López", patient_phone: "+54 9 11 5555-1111", starts_at: weekdayAt(1, 10), status: "confirmado", session_number: 3, treatment_notes: null, next_steps: null },
  { id: randomUUID(), professional_id: kineId, service_id: kPaq, patient_name: "Juan Pérez", patient_phone: "+54 9 11 5555-2222", starts_at: weekdayAt(1, 15), status: "reservado", session_number: 1, treatment_notes: null, next_steps: null },
  { id: randomUUID(), professional_id: kineId, service_id: kEval, patient_name: "Sofía Díaz", patient_phone: "+54 9 11 5555-3333", starts_at: weekdayAt(2, 11), status: "reservado", session_number: 1, treatment_notes: null, next_steps: null },
  { id: randomUUID(), professional_id: kineId, service_id: kSes, patient_name: "Diego Martínez", patient_phone: "+54 9 11 5555-4444", starts_at: weekdayAt(2, 16), status: "confirmado", session_number: 1, treatment_notes: null, next_steps: null },
  { id: randomUUID(), professional_id: kineId, service_id: kSes, patient_name: "Valentina Romero", patient_phone: "+54 9 11 5555-5555", starts_at: weekdayAt(3, 9), status: "reservado", session_number: 1, treatment_notes: null, next_steps: null },
  { id: randomUUID(), professional_id: kineId, service_id: kSes, patient_name: "Diego Martínez", patient_phone: "+54 9 11 5555-4444", starts_at: pastAt(3, 12), status: "cancelado", session_number: 1, treatment_notes: null, next_steps: null },
  // Cancelado A FUTURO = hueco liberado para reofrecer (aparece en /panel/recupero).
  { id: randomUUID(), professional_id: kineId, service_id: kSes, patient_name: "Tomás Herrera", patient_phone: "+54 9 11 5555-6666", starts_at: weekdayAt(2, 17), status: "cancelado", session_number: 1, treatment_notes: null, next_steps: null },
  // Turno que se recuperó desde la lista de espera (para el KPI $ recuperado).
  { id: kRecoveredAppt, professional_id: kineId, service_id: kSes, patient_name: "Brenda Sosa", patient_phone: "+54 9 11 5555-7777", starts_at: weekdayAt(3, 15), status: "reservado", session_number: 1, treatment_notes: null, next_steps: null },

  // --- Estética ---
  { id: randomUUID(), professional_id: estId, service_id: eFac, patient_name: "Carla Gómez", patient_phone: "+54 9 11 4444-1111", starts_at: weekdayAt(1, 11), status: "confirmado", session_number: 1, treatment_notes: null, next_steps: null },
  { id: randomUUID(), professional_id: estId, service_id: eDepi, patient_name: "Luciana Ruiz", patient_phone: "+54 9 11 4444-2222", starts_at: pastAt(7, 16), status: "completado", session_number: 1, treatment_notes: "Primera sesión de depilación definitiva, zona piernas completas. Piel sin reacciones.", next_steps: "Evitar sol directo y exfoliación por 48 hs. Próxima sesión en 4 semanas." },
  { id: randomUUID(), professional_id: estId, service_id: eDepi, patient_name: "Luciana Ruiz", patient_phone: "+54 9 11 4444-2222", starts_at: weekdayAt(2, 16), status: "reservado", session_number: 2, treatment_notes: null, next_steps: null },
  { id: randomUUID(), professional_id: estId, service_id: eMas, patient_name: "Florencia Álvarez", patient_phone: "+54 9 11 4444-3333", starts_at: weekdayAt(1, 17), status: "confirmado", session_number: 1, treatment_notes: null, next_steps: null },
  { id: randomUUID(), professional_id: estId, service_id: eFac, patient_name: "Agustina Torres", patient_phone: "+54 9 11 4444-4444", starts_at: weekdayAt(3, 10), status: "reservado", session_number: 1, treatment_notes: null, next_steps: null },
];
await sql`insert into appointments ${sql(appts)}`;

// Lista de espera (recupero de cancelaciones). created_at escalonado para que se
// vea el orden de llegada = prioridad. Una entrada ya "convertido" (recuperada).
const hAgo = (h) => new Date(Date.now() - h * 3600 * 1000).toISOString();
const wlEntries = [
  { id: randomUUID(), professional_id: kineId, patient_name: "Brenda Sosa", patient_phone: "+54 9 11 5555-7777", service_id: kSes, note: null, status: "convertido", converted_appointment_id: kRecoveredAppt, created_at: hAgo(72) },
  { id: randomUUID(), professional_id: kineId, patient_name: "Martín Gómez", patient_phone: "+54 9 11 5555-8888", service_id: kSes, note: "Prefiero después de las 18h.", status: "esperando", converted_appointment_id: null, created_at: hAgo(48) },
  { id: randomUUID(), professional_id: kineId, patient_name: "Lucía Fernández", patient_phone: "+54 9 11 5555-9999", service_id: null, note: "Cualquier turno de mañana.", status: "esperando", converted_appointment_id: null, created_at: hAgo(20) },
  { id: randomUUID(), professional_id: estId, patient_name: "Paula Ríos", patient_phone: "+54 9 11 4444-5555", service_id: eFac, note: null, status: "esperando", converted_appointment_id: null, created_at: hAgo(30) },
];
await sql`insert into waitlist ${sql(wlEntries)}`;

await sql.end();
console.log("✅ Seed Supabase: 2 usuarios Auth + profesionales/servicios/turnos + lista de espera.");
