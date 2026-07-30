"use server";

import { randomUUID } from "node:crypto";
import { and, eq, notInArray } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { appointments, professionals, waitlist } from "@/db/schema";
import { FREED_STATUSES } from "@/lib/appointment";

// Anotarse en la lista de espera (recupero de cancelaciones). Self-service desde
// la página pública del profesional: si no hay horario que sirva, el paciente
// deja su contacto y, cuando se libera un hueco, el profesional se lo ofrece.
export async function joinWaitlist(slug: string, formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const serviceId = String(formData.get("serviceId") ?? "").trim() || null;
  const note = String(formData.get("note") ?? "").trim() || null;

  const [pro] = await db
    .select()
    .from(professionals)
    .where(eq(professionals.slug, slug))
    .limit(1);

  if (!pro || !name || !phone) {
    redirect(`/${slug}?wlerror=1`);
  }

  await db.insert(waitlist).values({
    id: randomUUID(),
    professionalId: pro.id,
    patientName: name,
    patientPhone: phone,
    serviceId,
    note,
    status: "esperando",
  });

  revalidatePath(`/${slug}`);
  redirect(`/${slug}?waitlisted=1`);
}

export async function bookAction(slug: string, formData: FormData) {
  const serviceId = String(formData.get("serviceId") ?? "");
  const startsAt = String(formData.get("startsAt") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();

  const [pro] = await db
    .select()
    .from(professionals)
    .where(eq(professionals.slug, slug))
    .limit(1);

  if (!pro || !serviceId || !startsAt || !name || !phone) {
    redirect(`/${slug}?error=1`);
  }

  const [clash] = await db
    .select()
    .from(appointments)
    .where(
      and(
        eq(appointments.professionalId, pro.id),
        eq(appointments.startsAt, startsAt),
        notInArray(appointments.status, FREED_STATUSES),
      ),
    )
    .limit(1);

  if (clash) {
    redirect(`/${slug}?taken=1`);
  }

  const apptId = randomUUID();
  await db.insert(appointments).values({
    id: apptId,
    professionalId: pro.id,
    serviceId,
    patientName: name,
    patientPhone: phone,
    startsAt,
    status: "reservado",
    sessionNumber: 1,
  });

  revalidatePath(`/${slug}`);
  revalidatePath(`/panel/agenda`);
  revalidatePath(`/panel/dashboard`);
  redirect(`/${slug}/confirmado?appt=${apptId}`);
}
