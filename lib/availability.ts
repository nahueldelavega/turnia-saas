import { and, eq, notInArray } from "drizzle-orm";
import { db } from "@/db";
import { appointments } from "@/db/schema";
import { FREED_STATUSES } from "@/lib/appointment";
import type { WeeklyAvailability, TimeRange } from "@/db/schema";

export type Slot = { iso: string; label: string };
export type DaySlots = { date: string; slots: Slot[] };

// "HH:MM" -> minutos desde medianoche. Devuelve null si no parsea.
function toMinutes(hhmm: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
}

// Franjas de un día de semana (0=Dom..6=Sáb). Usa la disponibilidad guardada;
// si no hay, cae al fallback openHour/closeHour de lunes a viernes.
function rangesForDay(
  dow: number,
  availability: WeeklyAvailability | null | undefined,
  openHour: number,
  closeHour: number,
): TimeRange[] {
  if (availability && typeof availability === "object") {
    const ranges = availability[String(dow)];
    return Array.isArray(ranges) ? ranges : [];
  }
  // Fallback: lun-vie con el horario corrido; fin de semana cerrado.
  if (dow === 0 || dow === 6) return [];
  return [
    {
      start: `${String(openHour).padStart(2, "0")}:00`,
      end: `${String(closeHour).padStart(2, "0")}:00`,
    },
  ];
}

// Horarios disponibles de los próximos días según la disponibilidad del
// profesional (grilla de `stepMin` menos lo ya tomado).
export async function getAvailableSlots(opts: {
  professionalId: string;
  openHour: number;
  closeHour: number;
  availability?: WeeklyAvailability | null;
  stepMin?: number;
  days?: number;
}): Promise<DaySlots[]> {
  const {
    professionalId,
    openHour,
    closeHour,
    availability,
    stepMin = 45,
    days = 4,
  } = opts;

  const rows = await db
    .select({ startsAt: appointments.startsAt })
    .from(appointments)
    .where(
      and(
        eq(appointments.professionalId, professionalId),
        notInArray(appointments.status, FREED_STATUSES),
      ),
    );
  const taken = new Set(rows.map((r) => r.startsAt));

  const result: DaySlots[] = [];
  const now = new Date();
  let added = 0;
  let offset = 0;

  while (added < days && offset < 21) {
    const d = new Date(now);
    d.setDate(now.getDate() + offset);
    offset++;

    const ranges = rangesForDay(d.getDay(), availability, openHour, closeHour);
    if (ranges.length === 0) continue;

    const slots: Slot[] = [];
    for (const range of ranges) {
      const startMin = toMinutes(range.start);
      const endMin = toMinutes(range.end);
      if (startMin === null || endMin === null || endMin <= startMin) continue;

      for (let t = startMin; t < endMin; t += stepMin) {
        const slot = new Date(d);
        slot.setHours(Math.floor(t / 60), t % 60, 0, 0);
        if (slot <= now) continue;
        const iso = slot.toISOString();
        if (taken.has(iso)) continue;
        slots.push({
          iso,
          label: slot.toLocaleTimeString("es-AR", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
          }),
        });
      }
    }

    if (slots.length) {
      // Ordenar por hora (por si hay franjas fuera de orden) y evitar duplicados.
      slots.sort((a, b) => a.iso.localeCompare(b.iso));
      result.push({
        date: d.toLocaleDateString("es-AR", {
          weekday: "long",
          day: "numeric",
          month: "long",
        }),
        slots,
      });
      added++;
    }
  }

  return result;
}
