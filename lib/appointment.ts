import type { Appointment } from "@/db/schema";

export type AppointmentStatus = Appointment["status"];

// Estados en los que un turno NO ocupa su horario → el hueco queda LIBRE:
// - "cancelado": el paciente (o el profesional) lo canceló.
// - "reprogramado": el paciente lo movió a otro horario; el viejo queda libre.
// Ambos se listan como "huecos liberados" en el recupero, pero SOLO "cancelado"
// cuenta como cancelación en las métricas.
export const FREED_STATUSES: AppointmentStatus[] = ["cancelado", "reprogramado"];

export function isFreed(status: string): boolean {
  return (FREED_STATUSES as string[]).includes(status);
}
