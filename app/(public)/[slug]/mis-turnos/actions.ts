"use server";

import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq, inArray, notInArray } from "drizzle-orm";
import { db } from "@/db";
import { appointments, professionals } from "@/db/schema";
import { clientCookieName, getClientPhone } from "@/lib/session";
import { FREED_STATUSES } from "@/lib/appointment";

export async function clientLogin(slug: string, formData: FormData) {
  const phone = String(formData.get("phone") ?? "").trim();
  if (!phone) redirect(`/${slug}/ingresar?error=1`);

  // Demo: ingreso por teléfono (sin verificación). En producción: OTP por WhatsApp.
  cookies().set(clientCookieName(slug), phone, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });
  redirect(`/${slug}/mis-turnos`);
}

export async function clientLogout(slug: string) {
  cookies().delete(clientCookieName(slug));
  redirect(`/${slug}/ingresar`);
}

// Reprogramación por el paciente: mueve su turno a otro horario. El horario
// viejo queda como "reprogramado" (libre) y aparece en el recupero del
// profesional; se crea un turno nuevo (reservado) en el horario elegido.
export async function rescheduleAppointment(
  slug: string,
  apptId: string,
  formData: FormData,
) {
  const newStartsAt = String(formData.get("startsAt") ?? "");
  const phone = getClientPhone(slug);
  if (!phone) redirect(`/${slug}/ingresar`);

  const [pro] = await db
    .select()
    .from(professionals)
    .where(eq(professionals.slug, slug))
    .limit(1);
  if (!pro) redirect(`/${slug}`);

  // El turno debe ser del paciente y estar activo (reservado/confirmado).
  const [appt] = await db
    .select()
    .from(appointments)
    .where(
      and(
        eq(appointments.id, apptId),
        eq(appointments.professionalId, pro.id),
        eq(appointments.patientPhone, phone),
        inArray(appointments.status, ["reservado", "confirmado"]),
      ),
    )
    .limit(1);
  if (!appt || !newStartsAt) redirect(`/${slug}/mis-turnos`);

  // Que el nuevo horario no esté ocupado.
  const [clash] = await db
    .select()
    .from(appointments)
    .where(
      and(
        eq(appointments.professionalId, pro.id),
        eq(appointments.startsAt, newStartsAt),
        notInArray(appointments.status, FREED_STATUSES),
      ),
    )
    .limit(1);
  if (clash) redirect(`/${slug}/reprogramar/${apptId}?taken=1`);

  await db
    .update(appointments)
    .set({ status: "reprogramado" })
    .where(eq(appointments.id, appt.id));
  await db.insert(appointments).values({
    id: randomUUID(),
    professionalId: pro.id,
    serviceId: appt.serviceId,
    patientName: appt.patientName,
    patientPhone: appt.patientPhone,
    startsAt: newStartsAt,
    status: "reservado",
    sessionNumber: appt.sessionNumber,
  });

  revalidatePath(`/${slug}/mis-turnos`);
  revalidatePath(`/${slug}`);
  revalidatePath(`/panel/agenda`);
  revalidatePath(`/panel/recupero`);
  revalidatePath(`/panel/dashboard`);
  redirect(`/${slug}/mis-turnos?repro=1`);
}

export async function clientCancel(slug: string, formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const phone = String(formData.get("phone") ?? "");
  const [pro] = await db
    .select()
    .from(professionals)
    .where(eq(professionals.slug, slug))
    .limit(1);

  if (id && phone && pro) {
    await db
      .update(appointments)
      .set({ status: "cancelado" })
      .where(
        and(
          eq(appointments.id, id),
          eq(appointments.professionalId, pro.id),
          eq(appointments.patientPhone, phone),
        ),
      );
  }
  revalidatePath(`/${slug}/mis-turnos`);
}
