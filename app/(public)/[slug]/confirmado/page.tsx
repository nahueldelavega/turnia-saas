import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import {
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock,
  MessageCircle,
  User,
} from "lucide-react";

import { db } from "@/db";
import { professionals, services, appointments } from "@/db/schema";
import { copyFor, type Vertical } from "@/lib/vertical";
import { money, fmtDate, fmtTime, cap } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ScrollToTop } from "@/components/scroll-to-top";

export const dynamic = "force-dynamic";

export default async function Confirmado({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: { appt?: string };
}) {
  const [pro] = await db
    .select()
    .from(professionals)
    .where(eq(professionals.slug, params.slug))
    .limit(1);
  if (!pro) notFound();

  const c = copyFor(pro.vertical as Vertical);

  const apptId = searchParams.appt ?? "";
  const [appt] = apptId
    ? await db
        .select({
          startsAt: appointments.startsAt,
          patientName: appointments.patientName,
          serviceName: services.name,
          durationMin: services.durationMin,
          priceCents: services.priceCents,
          sessionsCount: services.sessionsCount,
        })
        .from(appointments)
        .innerJoin(services, eq(appointments.serviceId, services.id))
        .where(
          and(
            eq(appointments.id, apptId),
            eq(appointments.professionalId, pro.id),
          ),
        )
        .limit(1)
    : [];

  // Sin turno válido no hay nada que confirmar → de vuelta a reservar.
  if (!appt) redirect(`/${params.slug}`);

  return (
    <main className="mx-auto max-w-lg px-4 py-10 sm:px-6 sm:py-16">
      <ScrollToTop />
      <div className="flex flex-col items-center text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
          <CheckCircle2 className="h-8 w-8" />
        </span>
        <h1 className="mt-4 text-2xl font-bold">
          ¡{cap(c.appointment)} reservada!
        </h1>
        <p className="mt-1 text-muted-foreground">
          {appt.patientName}, te esperamos en {pro.name}.
        </p>
      </div>

      <Card className="mt-8">
        <CardContent className="divide-y divide-border p-0">
          <Row
            Icon={ClipboardList}
            label={cap(c.service)}
            value={
              <>
                {appt.serviceName}
                {appt.sessionsCount > 1 && (
                  <span className="ml-1 text-muted-foreground">
                    · {appt.sessionsCount} {c.appointmentPlural}
                  </span>
                )}
              </>
            }
          />
          <Row
            Icon={CalendarClock}
            label="Fecha y hora"
            value={
              <span className="capitalize">
                {fmtDate(appt.startsAt)} · {fmtTime(appt.startsAt)} hs
              </span>
            }
          />
          <Row
            Icon={Clock}
            label="Duración"
            value={`${appt.durationMin} min`}
          />
          <Row
            Icon={User}
            label="A nombre de"
            value={appt.patientName}
          />
          <Row
            Icon={ClipboardList}
            label="Precio"
            value={money(appt.priceCents)}
          />
        </CardContent>
      </Card>

      <div className="mt-6 flex items-start gap-2.5 rounded-lg border border-primary/20 bg-primary/5 p-4 text-sm">
        <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <p className="text-muted-foreground">
          En producción recibirías la confirmación y los recordatorios por{" "}
          <span className="font-medium text-foreground">WhatsApp</span>. Si
          necesitás reprogramar, escribinos.
        </p>
      </div>

      <div className="mt-8 flex flex-col gap-2 sm:flex-row">
        <Button asChild className="flex-1">
          <Link href={`/${pro.slug}/mis-turnos`}>Ver mis {c.appointmentPlural}</Link>
        </Button>
        <Button asChild variant="outline" className="flex-1">
          <Link href={`/${pro.slug}`}>Reservar otra</Link>
        </Button>
      </div>
    </main>
  );
}

function Row({
  Icon,
  label,
  value,
}: {
  Icon: typeof CheckCircle2;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 px-4 py-3.5">
      <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="ml-auto text-right text-sm font-medium">{value}</span>
    </div>
  );
}
