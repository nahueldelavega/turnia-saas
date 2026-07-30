import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { appointments, services, waitlist } from "@/db/schema";
import { isFreed } from "@/lib/appointment";

export type TenantMetrics = {
  turnosHoy: number;
  proximos7: number;
  ingresosMesCents: number;
  cancelacionesMes: number;
  pacientes: number;
  enEspera: number;
  recuperados: number;
  ingresoRecuperadoCents: number;
};

// KPIs del dashboard del profesional, calculados desde los turnos.
export async function getTenantMetrics(
  professionalId: string,
): Promise<TenantMetrics> {
  const rows = await db
    .select({
      startsAt: appointments.startsAt,
      status: appointments.status,
      phone: appointments.patientPhone,
      priceCents: services.priceCents,
      sessionsCount: services.sessionsCount,
    })
    .from(appointments)
    .innerJoin(services, eq(appointments.serviceId, services.id))
    .where(eq(appointments.professionalId, professionalId));

  const now = new Date();
  const todayStr = now.toDateString();
  const in7 = new Date(now);
  in7.setDate(now.getDate() + 7);
  const monthKey = `${now.getFullYear()}-${now.getMonth()}`;

  let turnosHoy = 0;
  let proximos7 = 0;
  let ingresosMesCents = 0;
  let cancelacionesMes = 0;
  const phones = new Set<string>();

  for (const r of rows) {
    const d = new Date(r.startsAt);
    const active = !isFreed(r.status);
    if (active) phones.add(r.phone);
    if (active && d.toDateString() === todayStr) turnosHoy++;
    if (active && d > now && d <= in7) proximos7++;

    const mk = `${d.getFullYear()}-${d.getMonth()}`;
    if (mk === monthKey) {
      if (r.status === "cancelado") {
        cancelacionesMes++;
      } else if (active) {
        ingresosMesCents += Math.round(r.priceCents / Math.max(1, r.sessionsCount));
      }
    }
  }

  // Recupero: lista de espera + turnos recuperados (plata recuperada).
  const wl = await db
    .select({
      status: waitlist.status,
      convId: waitlist.convertedAppointmentId,
    })
    .from(waitlist)
    .where(eq(waitlist.professionalId, professionalId));

  const enEspera = wl.filter((w) => w.status === "esperando").length;
  const convIds = wl
    .filter((w) => w.status === "convertido" && w.convId)
    .map((w) => w.convId as string);

  let ingresoRecuperadoCents = 0;
  if (convIds.length) {
    const recs = await db
      .select({
        priceCents: services.priceCents,
        sessionsCount: services.sessionsCount,
      })
      .from(appointments)
      .innerJoin(services, eq(appointments.serviceId, services.id))
      .where(inArray(appointments.id, convIds));
    for (const r of recs) {
      ingresoRecuperadoCents += Math.round(
        r.priceCents / Math.max(1, r.sessionsCount),
      );
    }
  }

  return {
    turnosHoy,
    proximos7,
    ingresosMesCents,
    cancelacionesMes,
    pacientes: phones.size,
    enEspera,
    recuperados: convIds.length,
    ingresoRecuperadoCents,
  };
}
