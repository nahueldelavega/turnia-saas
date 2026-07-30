import { and, asc, eq, inArray, notInArray } from "drizzle-orm";
import {
  AlertCircle,
  CalendarX2,
  CheckCircle2,
  Hourglass,
  Phone,
  Repeat,
  X,
} from "lucide-react";

import { db } from "@/db";
import { appointments, services, waitlist } from "@/db/schema";
import { requireProfessional } from "@/lib/auth-tenant";
import { copyFor, type Vertical } from "@/lib/vertical";
import { fmtDate, fmtTime } from "@/lib/format";
import { FREED_STATUSES } from "@/lib/appointment";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollToTop } from "@/components/scroll-to-top";
import { recoverSlot, discardWaitlist } from "../../actions";

export const dynamic = "force-dynamic";

export default async function Recupero({
  searchParams,
}: {
  searchParams: { saved?: string; error?: string };
}) {
  const { pro } = await requireProfessional();
  const c = copyFor(pro.vertical as Vertical);

  // Huecos liberados = turnos cancelados o reprogramados a futuro (los pasados no
  // se recuperan). Un turno reprogramado libera su horario viejo para reofrecer.
  const cancelled = await db
    .select({
      id: appointments.id,
      startsAt: appointments.startsAt,
      serviceName: services.name,
    })
    .from(appointments)
    .innerJoin(services, eq(appointments.serviceId, services.id))
    .where(
      and(
        eq(appointments.professionalId, pro.id),
        inArray(appointments.status, FREED_STATUSES),
      ),
    );
  // Horarios que ya tienen un turno activo (para no mostrar como "libre" un hueco
  // que ya se volvió a llenar, p. ej. tras recuperarlo).
  const activeRows = await db
    .select({ startsAt: appointments.startsAt })
    .from(appointments)
    .where(
      and(
        eq(appointments.professionalId, pro.id),
        notInArray(appointments.status, FREED_STATUSES),
      ),
    );
  const activeSlots = new Set(activeRows.map((a) => a.startsAt));

  const freed = cancelled
    .filter(
      (a) =>
        new Date(a.startsAt).getTime() >= Date.now() &&
        !activeSlots.has(a.startsAt),
    )
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));

  // Lista de espera (esperando), por orden de llegada = prioridad.
  const waiting = await db
    .select({
      id: waitlist.id,
      patientName: waitlist.patientName,
      patientPhone: waitlist.patientPhone,
      note: waitlist.note,
      createdAt: waitlist.createdAt,
      serviceName: services.name,
    })
    .from(waitlist)
    .leftJoin(services, eq(waitlist.serviceId, services.id))
    .where(
      and(
        eq(waitlist.professionalId, pro.id),
        eq(waitlist.status, "esperando"),
      ),
    )
    .orderBy(asc(waitlist.createdAt));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Recupero"
        description={`Cuando se cancela un ${c.appointment}, ofrecé ese lugar a quien está en lista de espera para no perder el hueco.`}
      />

      {(searchParams.saved || searchParams.error) && <ScrollToTop />}
      {searchParams.saved === "recuperado" && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          ¡Turno recuperado! Se reservó el lugar para quien esperaba.
        </div>
      )}
      {searchParams.error === "ocupado" && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          Ese horario ya está ocupado. Elegí otro hueco.
        </div>
      )}

      {/* Huecos liberados */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Repeat className="h-4 w-4 text-primary" />
            Huecos liberados
            {freed.length > 0 && <Badge variant="secondary">{freed.length}</Badge>}
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            {c.appointmentPlural} cancelados a futuro, listos para reofrecer.
          </p>
        </CardHeader>
        <CardContent>
          {freed.length === 0 ? (
            <div className="flex items-center gap-2 rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
              <CalendarX2 className="h-4 w-4" />
              No hay {c.appointmentPlural} cancelados a futuro. Cuando se cancele
              uno, aparece acá para reofrecerlo.
            </div>
          ) : (
            <ul className="grid gap-3">
              {freed.map((f) => (
                <li
                  key={f.id}
                  className="flex flex-col gap-3 rounded-lg border border-border bg-background p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-sm font-medium capitalize">
                      {fmtDate(f.startsAt)} · {fmtTime(f.startsAt)} hs
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {f.serviceName}
                    </p>
                  </div>
                  {waiting.length === 0 ? (
                    <span className="text-xs text-muted-foreground">
                      Nadie en lista de espera todavía.
                    </span>
                  ) : (
                    <form
                      action={recoverSlot}
                      className="flex items-center gap-2"
                    >
                      <input type="hidden" name="freedApptId" value={f.id} />
                      <select
                        name="waitlistId"
                        required
                        defaultValue=""
                        className="h-9 max-w-[180px] rounded-md border border-border bg-background px-2 text-sm"
                      >
                        <option value="" disabled>
                          Ofrecer a…
                        </option>
                        {waiting.map((w) => (
                          <option key={w.id} value={w.id}>
                            {w.patientName}
                          </option>
                        ))}
                      </select>
                      <Button type="submit" size="sm">
                        Recuperar
                      </Button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Lista de espera */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Hourglass className="h-4 w-4 text-primary" />
            Lista de espera
            {waiting.length > 0 && (
              <Badge variant="secondary">{waiting.length}</Badge>
            )}
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Por orden de llegada. Se anotan desde tu página pública.
          </p>
        </CardHeader>
        <CardContent>
          {waiting.length === 0 ? (
            <div className="flex items-center gap-2 rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
              <Hourglass className="h-4 w-4" />
              Nadie en lista de espera por ahora.
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {waiting.map((w, i) => (
                <li
                  key={w.id}
                  className="flex items-start justify-between gap-3 py-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium">
                      <span className="mr-1.5 text-xs text-muted-foreground">
                        {i + 1}.
                      </span>
                      {w.patientName}
                    </p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Phone className="h-3 w-3" />
                        {w.patientPhone}
                      </span>
                      <span>{w.serviceName ?? `Cualquier ${c.service}`}</span>
                    </p>
                    {w.note && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        “{w.note}”
                      </p>
                    )}
                  </div>
                  <form action={discardWaitlist}>
                    <input type="hidden" name="id" value={w.id} />
                    <Button
                      type="submit"
                      variant="ghost"
                      size="icon"
                      aria-label="Quitar de la lista"
                      className="text-muted-foreground"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
