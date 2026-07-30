import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { and, eq, inArray } from "drizzle-orm";
import { ArrowLeft, CalendarClock, AlertCircle, CalendarX2 } from "lucide-react";

import { db } from "@/db";
import { professionals, services, appointments } from "@/db/schema";
import { copyFor, type Vertical } from "@/lib/vertical";
import { getClientPhone } from "@/lib/session";
import { getAvailableSlots } from "@/lib/availability";
import { fmtDateTime } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ScrollToTop } from "@/components/scroll-to-top";
import { rescheduleAppointment } from "../../mis-turnos/actions";

export const dynamic = "force-dynamic";

export default async function Reprogramar({
  params,
  searchParams,
}: {
  params: { slug: string; apptId: string };
  searchParams: { taken?: string };
}) {
  const phone = getClientPhone(params.slug);
  if (!phone) redirect(`/${params.slug}/ingresar`);

  const [pro] = await db
    .select()
    .from(professionals)
    .where(eq(professionals.slug, params.slug))
    .limit(1);
  if (!pro) notFound();
  const c = copyFor(pro.vertical as Vertical);

  const [appt] = await db
    .select({
      id: appointments.id,
      startsAt: appointments.startsAt,
      serviceName: services.name,
    })
    .from(appointments)
    .innerJoin(services, eq(appointments.serviceId, services.id))
    .where(
      and(
        eq(appointments.id, params.apptId),
        eq(appointments.professionalId, pro.id),
        eq(appointments.patientPhone, phone),
        inArray(appointments.status, ["reservado", "confirmado"]),
      ),
    )
    .limit(1);
  if (!appt) redirect(`/${params.slug}/mis-turnos`);

  const days = await getAvailableSlots({
    professionalId: pro.id,
    openHour: pro.openHour,
    closeHour: pro.closeHour,
    availability: pro.availability,
    days: 4,
  });

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
      <Link
        href={`/${pro.slug}/mis-turnos`}
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Volver a mis {c.appointmentPlural}
      </Link>

      <h1 className="mt-4 text-2xl font-bold">Reprogramar {c.appointment}</h1>
      <p className="mt-1 text-muted-foreground">
        {appt.serviceName} ·{" "}
        <span className="capitalize">{fmtDateTime(appt.startsAt)}</span>
      </p>

      {searchParams.taken && (
        <>
          <ScrollToTop />
          <div className="mt-6 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            Ese horario se acaba de ocupar. Elegí otro, por favor.
          </div>
        </>
      )}

      <form
        action={rescheduleAppointment.bind(null, pro.slug, appt.id)}
        className="mt-8 space-y-4"
      >
        <h2 className="text-sm font-semibold">Elegí el nuevo horario</h2>
        <div className="space-y-4">
          {days.map((d) => (
            <Card key={d.date}>
              <CardContent className="p-4">
                <p className="flex items-center gap-1.5 text-xs font-medium capitalize text-muted-foreground">
                  <CalendarClock className="h-3.5 w-3.5" />
                  {d.date}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {d.slots.map((sl) => (
                    <label
                      key={sl.iso}
                      className="cursor-pointer rounded-md border border-border bg-background px-3 py-1.5 text-sm font-medium transition-colors hover:border-primary has-[:checked]:border-primary has-[:checked]:bg-primary has-[:checked]:text-primary-foreground"
                    >
                      <input
                        type="radio"
                        name="startsAt"
                        value={sl.iso}
                        required
                        className="sr-only"
                      />
                      {sl.label}
                    </label>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
          {days.length === 0 && (
            <div className="flex items-center gap-2 rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
              <CalendarX2 className="h-4 w-4" />
              No hay horarios disponibles por ahora.
            </div>
          )}
        </div>
        <Button type="submit" size="lg" className="w-full sm:w-auto">
          Confirmar nuevo horario
        </Button>
      </form>
    </main>
  );
}
