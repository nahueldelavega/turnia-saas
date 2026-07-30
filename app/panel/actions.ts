"use server";

import { randomUUID } from "node:crypto";
import { and, eq, inArray, notInArray } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { db } from "@/db";
import {
  appointments,
  services,
  professionals,
  waitlist,
  type WeeklyAvailability,
} from "@/db/schema";
import { FREED_STATUSES } from "@/lib/appointment";
import { createClient } from "@/lib/supabase/server";
import { ownedTenant, IMPERSONATE_COOKIE } from "@/lib/auth-tenant";

const STATUSES = ["reservado", "confirmado", "completado", "cancelado"] as const;

export async function tenantLogin(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const supabase = createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirect(`/panel/login?error=1`);
  redirect(`/panel/dashboard`);
}

export async function tenantLogout() {
  const supabase = createClient();
  await supabase.auth.signOut();
  cookies().delete(IMPERSONATE_COOKIE);
  redirect(`/panel/login`);
}

// Super-admin: dejar de impersonar y volver al panel de Turnia.
export async function stopImpersonating() {
  cookies().delete(IMPERSONATE_COOKIE);
  redirect(`/admin/profesionales`);
}

export async function setStatus(formData: FormData) {
  const pro = await ownedTenant();
  if (!pro) return;
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (id && (STATUSES as readonly string[]).includes(status)) {
    await db
      .update(appointments)
      .set({ status: status as (typeof STATUSES)[number] })
      .where(
        and(eq(appointments.id, id), eq(appointments.professionalId, pro.id)),
      );
  }
  revalidatePath(`/panel/agenda`);
  revalidatePath(`/panel/dashboard`);
}

export async function saveSessionNotes(formData: FormData) {
  const pro = await ownedTenant();
  if (!pro) return;
  const id = String(formData.get("id") ?? "");
  const treatmentNotes = String(formData.get("treatmentNotes") ?? "").trim();
  const nextSteps = String(formData.get("nextSteps") ?? "").trim();
  if (id) {
    await db
      .update(appointments)
      .set({
        treatmentNotes: treatmentNotes || null,
        nextSteps: nextSteps || null,
      })
      .where(
        and(eq(appointments.id, id), eq(appointments.professionalId, pro.id)),
      );
  }
  revalidatePath(`/panel/agenda`);
  revalidatePath(`/${pro.slug}/mis-turnos`);
  redirect(`/panel/agenda/${id}?saved=1`);
}

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

// Guarda la disponibilidad semanal (por día, con múltiples franjas). Sanitiza
// la entrada: sólo días 0-6, franjas con formato "HH:MM" válido y start < end.
export async function saveAvailability(formData: FormData) {
  const pro = await ownedTenant();
  if (!pro) return;

  const clean: WeeklyAvailability = {};
  try {
    const raw = JSON.parse(String(formData.get("availability") ?? "{}"));
    for (const key of Object.keys(raw)) {
      if (!/^[0-6]$/.test(key)) continue;
      const ranges = Array.isArray(raw[key]) ? raw[key] : [];
      const ok = ranges
        .filter(
          (r: unknown): r is { start: string; end: string } =>
            !!r &&
            typeof (r as { start?: unknown }).start === "string" &&
            typeof (r as { end?: unknown }).end === "string" &&
            HHMM.test((r as { start: string }).start) &&
            HHMM.test((r as { end: string }).end) &&
            (r as { start: string }).start < (r as { end: string }).end,
        )
        .map((r) => ({ start: r.start, end: r.end }));
      if (ok.length) clean[key] = ok;
    }
  } catch {
    // JSON inválido → no tocamos la disponibilidad.
    redirect(`/panel/ajustes?error=1`);
  }

  await db
    .update(professionals)
    .set({ availability: clean })
    .where(eq(professionals.id, pro.id));
  revalidatePath(`/panel/ajustes`);
  revalidatePath(`/${pro.slug}`);
  redirect(`/panel/ajustes?saved=disponibilidad`);
}

// Guarda el perfil público de contacto/ubicación.
export async function saveProfile(formData: FormData) {
  const pro = await ownedTenant();
  if (!pro) return;
  const contactPhone = String(formData.get("contactPhone") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();
  const about = String(formData.get("about") ?? "").trim();
  await db
    .update(professionals)
    .set({
      contactPhone: contactPhone || null,
      address: address || null,
      about: about || null,
    })
    .where(eq(professionals.id, pro.id));
  revalidatePath(`/panel/ajustes`);
  revalidatePath(`/${pro.slug}`);
  redirect(`/panel/ajustes?saved=perfil`);
}

// Recupero: asigna una persona de la lista de espera a un hueco liberado (un
// turno cancelado a futuro). Crea el turno reservado y marca la entrada como
// convertida (guardando el id del turno para métricas). A futuro, este paso lo
// dispararía la automatización por WhatsApp con confirmación del paciente.
export async function recoverSlot(formData: FormData) {
  const pro = await ownedTenant();
  if (!pro) return;
  const waitlistId = String(formData.get("waitlistId") ?? "");
  const freedApptId = String(formData.get("freedApptId") ?? "");
  if (!waitlistId || !freedApptId) return;

  const [wl] = await db
    .select()
    .from(waitlist)
    .where(
      and(
        eq(waitlist.id, waitlistId),
        eq(waitlist.professionalId, pro.id),
        eq(waitlist.status, "esperando"),
      ),
    )
    .limit(1);

  const [freed] = await db
    .select()
    .from(appointments)
    .where(
      and(
        eq(appointments.id, freedApptId),
        eq(appointments.professionalId, pro.id),
        inArray(appointments.status, FREED_STATUSES),
      ),
    )
    .limit(1);

  if (!wl || !freed) return;

  // Evitar doble-booking: que no haya ya un turno activo en ese horario.
  const [clash] = await db
    .select()
    .from(appointments)
    .where(
      and(
        eq(appointments.professionalId, pro.id),
        eq(appointments.startsAt, freed.startsAt),
        notInArray(appointments.status, FREED_STATUSES),
      ),
    )
    .limit(1);
  if (clash) redirect(`/panel/recupero?error=ocupado`);

  const newId = randomUUID();
  await db.insert(appointments).values({
    id: newId,
    professionalId: pro.id,
    serviceId: freed.serviceId,
    patientName: wl.patientName,
    patientPhone: wl.patientPhone,
    startsAt: freed.startsAt,
    status: "reservado",
    sessionNumber: 1,
  });
  await db
    .update(waitlist)
    .set({ status: "convertido", convertedAppointmentId: newId })
    .where(eq(waitlist.id, wl.id));

  revalidatePath(`/panel/recupero`);
  revalidatePath(`/panel/agenda`);
  revalidatePath(`/panel/dashboard`);
  redirect(`/panel/recupero?saved=recuperado`);
}

// Quitar a alguien de la lista de espera (ya no espera / no interesa).
export async function discardWaitlist(formData: FormData) {
  const pro = await ownedTenant();
  if (!pro) return;
  const id = String(formData.get("id") ?? "");
  if (id) {
    await db
      .update(waitlist)
      .set({ status: "descartado" })
      .where(and(eq(waitlist.id, id), eq(waitlist.professionalId, pro.id)));
  }
  revalidatePath(`/panel/recupero`);
}

export async function createService(formData: FormData) {
  const pro = await ownedTenant();
  if (!pro) return;
  const name = String(formData.get("name") ?? "").trim();
  const durationMin = Number(formData.get("durationMin")) || 45;
  const price = Number(formData.get("price")) || 0;
  const sessionsCount = Number(formData.get("sessionsCount")) || 1;
  if (!name) return;
  await db.insert(services).values({
    id: randomUUID(),
    professionalId: pro.id,
    name,
    durationMin,
    priceCents: Math.round(price * 100),
    sessionsCount,
  });
  revalidatePath(`/panel/servicios`);
}

export async function deleteService(formData: FormData) {
  const pro = await ownedTenant();
  if (!pro) return;
  const id = String(formData.get("id") ?? "");
  if (id) {
    await db
      .delete(services)
      .where(and(eq(services.id, id), eq(services.professionalId, pro.id)));
  }
  revalidatePath(`/panel/servicios`);
}
