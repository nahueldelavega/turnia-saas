import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { and, eq } from "drizzle-orm";
import {
  CalendarPlus,
  CalendarX2,
  Lightbulb,
  LogOut,
  Plus,
  CalendarSync,
  CheckCircle2,
} from "lucide-react";

import { db } from "@/db";
import { professionals, services, appointments } from "@/db/schema";
import { copyFor, type Vertical } from "@/lib/vertical";
import { getClientPhone } from "@/lib/session";
import { fmtDateTime } from "@/lib/format";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState } from "@/components/empty-state";
import { ScrollToTop } from "@/components/scroll-to-top";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { clientLogout, clientCancel } from "./actions";

export const dynamic = "force-dynamic";

export default async function MisTurnos({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: { repro?: string };
}) {
  const [pro] = await db
    .select()
    .from(professionals)
    .where(eq(professionals.slug, params.slug))
    .limit(1);
  if (!pro) notFound();

  const phone = getClientPhone(params.slug);
  if (!phone) redirect(`/${params.slug}/ingresar`);

  const c = copyFor(pro.vertical as Vertical);

  const rows = (
    await db
      .select({
        id: appointments.id,
        startsAt: appointments.startsAt,
        status: appointments.status,
        patientName: appointments.patientName,
        sessionNumber: appointments.sessionNumber,
        nextSteps: appointments.nextSteps,
        serviceName: services.name,
        sessionsCount: services.sessionsCount,
      })
      .from(appointments)
      .innerJoin(services, eq(appointments.serviceId, services.id))
      .where(
        and(
          eq(appointments.professionalId, pro.id),
          eq(appointments.patientPhone, phone),
        ),
      )
  )
    // El paciente no ve los turnos "reprogramado" (son el marcador del hueco
    // viejo que quedó libre; el turno vigente es el nuevo).
    .filter((r) => r.status !== "reprogramado")
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));

  const now = new Date();
  const proximos = rows.filter(
    (r) => r.status !== "cancelado" && new Date(r.startsAt) >= now,
  );
  const pasados = rows.filter(
    (r) => r.status === "cancelado" || new Date(r.startsAt) < now,
  );
  const nombre = rows[0]?.patientName;

  return (
    <main className="mx-auto max-w-xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            {pro.name}
          </p>
          <h1 className="mt-1 text-2xl font-bold">Mis {c.appointmentPlural}</h1>
          {nombre && (
            <p className="text-muted-foreground">Hola, {nombre} 👋</p>
          )}
        </div>
        <form action={clientLogout.bind(null, pro.slug)}>
          <Button variant="ghost" size="sm" className="text-muted-foreground">
            <LogOut className="h-4 w-4" />
            Salir
          </Button>
        </form>
      </div>

      {searchParams.repro && (
        <>
          <ScrollToTop />
          <div className="mt-6 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            ¡Listo! Reprogramaste tu {c.appointment}.
          </div>
        </>
      )}

      <div className="mt-6">
        <Button asChild className="w-full sm:w-auto">
          <Link href={`/${pro.slug}`}>
            <Plus className="h-4 w-4" />
            Reservar {c.appointment}
          </Link>
        </Button>
      </div>

      <h2 className="mt-8 text-sm font-semibold text-muted-foreground">
        Próximas
      </h2>
      <div className="mt-3 grid gap-2">
        {proximos.length === 0 ? (
          <EmptyState
            Icon={CalendarPlus}
            title={`No tenés ${c.appointmentPlural} próximas`}
            description={`Reservá una nueva cuando quieras.`}
          />
        ) : (
          proximos.map((r) => (
            <Card key={r.id}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium capitalize">
                      {fmtDateTime(r.startsAt)}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {r.serviceName}
                      {r.sessionsCount > 1
                        ? ` · ${c.appointment} ${r.sessionNumber}/${r.sessionsCount}`
                        : ""}
                    </p>
                  </div>
                  <StatusBadge status={r.status} />
                </div>
                {r.nextSteps && (
                  <div className="mt-3 flex items-start gap-2 rounded-md bg-accent p-3 text-xs text-accent-foreground">
                    <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>
                      <span className="font-semibold">Indicaciones:</span>{" "}
                      {r.nextSteps}
                    </span>
                  </div>
                )}
                <div className="mt-3 flex items-center gap-1">
                  <Button
                    asChild
                    variant="ghost"
                    size="sm"
                    className="-ml-2"
                  >
                    <Link href={`/${pro.slug}/reprogramar/${r.id}`}>
                      <CalendarSync className="h-4 w-4" />
                      Reprogramar
                    </Link>
                  </Button>
                  <form action={clientCancel.bind(null, pro.slug)}>
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="phone" value={phone} />
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                      Cancelar
                    </Button>
                  </form>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {pasados.length > 0 && (
        <>
          <h2 className="mt-8 text-sm font-semibold text-muted-foreground">
            Historial
          </h2>
          <div className="mt-3 grid gap-2">
            {pasados.map((r) => (
              <Card key={r.id}>
                <CardContent className="p-4 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={
                        r.status === "cancelado"
                          ? "capitalize text-muted-foreground line-through"
                          : "capitalize"
                      }
                    >
                      {fmtDateTime(r.startsAt)}
                    </span>
                    <StatusBadge status={r.status} />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {r.serviceName}
                  </p>
                  {r.nextSteps && (
                    <div className="mt-2 flex items-start gap-2 rounded-md bg-muted p-2.5 text-xs">
                      <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      <span>
                        <span className="font-semibold">Indicaciones:</span>{" "}
                        {r.nextSteps}
                      </span>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}
    </main>
  );
}
