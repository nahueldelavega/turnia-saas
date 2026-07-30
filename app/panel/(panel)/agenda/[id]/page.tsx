import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Lock,
  Send,
} from "lucide-react";

import { db } from "@/db";
import { services, appointments } from "@/db/schema";
import { copyFor, type Vertical } from "@/lib/vertical";
import { requireProfessional } from "@/lib/auth-tenant";
import { fmtDateTime, initials } from "@/lib/format";
import { StatusBadge } from "@/components/status-badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { saveSessionNotes } from "../../../actions";

export const dynamic = "force-dynamic";

export default async function SesionDetalle({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { saved?: string };
}) {
  const { pro } = await requireProfessional();
  const c = copyFor(pro.vertical as Vertical);

  const [turno] = await db
    .select({
      id: appointments.id,
      startsAt: appointments.startsAt,
      status: appointments.status,
      patientName: appointments.patientName,
      patientPhone: appointments.patientPhone,
      sessionNumber: appointments.sessionNumber,
      treatmentNotes: appointments.treatmentNotes,
      nextSteps: appointments.nextSteps,
      serviceName: services.name,
      sessionsCount: services.sessionsCount,
    })
    .from(appointments)
    .innerJoin(services, eq(appointments.serviceId, services.id))
    .where(
      and(
        eq(appointments.id, params.id),
        eq(appointments.professionalId, pro.id),
      ),
    )
    .limit(1);

  if (!turno) notFound();

  const firstName = turno.patientName.split(" ")[0];

  const historial = (
    await db
      .select({
        id: appointments.id,
        startsAt: appointments.startsAt,
        status: appointments.status,
        treatmentNotes: appointments.treatmentNotes,
        nextSteps: appointments.nextSteps,
        serviceName: services.name,
      })
      .from(appointments)
      .innerJoin(services, eq(appointments.serviceId, services.id))
      .where(
        and(
          eq(appointments.professionalId, pro.id),
          eq(appointments.patientPhone, turno.patientPhone),
        ),
      )
  )
    .filter((r) => r.id !== turno.id)
    .sort((a, b) => b.startsAt.localeCompare(a.startsAt));

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Button
        asChild
        variant="ghost"
        size="sm"
        className="-ml-2 text-muted-foreground"
      >
        <Link href="/panel/agenda">
          <ArrowLeft className="h-4 w-4" />
          Volver a la agenda
        </Link>
      </Button>

      <Card>
        <CardContent className="flex items-start gap-4 p-5">
          <Avatar className="h-12 w-12">
            <AvatarFallback>{initials(turno.patientName)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-lg font-semibold">{turno.patientName}</p>
              <StatusBadge status={turno.status} />
            </div>
            <p className="text-sm text-muted-foreground">{turno.patientPhone}</p>
            <p className="mt-2 text-sm capitalize">{fmtDateTime(turno.startsAt)}</p>
            <p className="text-sm text-muted-foreground">
              {turno.serviceName}
              {turno.sessionsCount > 1
                ? ` · ${c.appointment} ${turno.sessionNumber}/${turno.sessionsCount}`
                : ""}
            </p>
          </div>
        </CardContent>
      </Card>

      {searchParams.saved && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          Ficha guardada. Las indicaciones ya le aparecen al {c.client} en sus{" "}
          {c.appointmentPlural}.
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Ficha de {c.appointment}</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={saveSessionNotes} className="grid gap-5">
            <input type="hidden" name="id" value={turno.id} />
            <div className="grid gap-2">
              <Label htmlFor="treatmentNotes">
                <span className="flex items-center gap-1.5">
                  <ClipboardList className="h-4 w-4 text-muted-foreground" />
                  Evolución / qué se trabajó
                </span>
              </Label>
              <p className="flex items-center gap-1 text-xs text-muted-foreground">
                <Lock className="h-3 w-3" />
                Nota privada (no la ve el {c.client}).
              </p>
              <Textarea
                id="treatmentNotes"
                name="treatmentNotes"
                rows={4}
                defaultValue={turno.treatmentNotes ?? ""}
                placeholder={`Qué le hiciste a ${firstName} en esta ${c.appointment}, observaciones...`}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="nextSteps">
                <span className="flex items-center gap-1.5">
                  <Send className="h-4 w-4 text-muted-foreground" />
                  Pasos a seguir / indicaciones
                </span>
              </Label>
              <p className="text-xs text-muted-foreground">
                Esto sí lo ve el {c.client} en sus {c.appointmentPlural}.
              </p>
              <Textarea
                id="nextSteps"
                name="nextSteps"
                rows={3}
                defaultValue={turno.nextSteps ?? ""}
                placeholder="Ejercicios, cuidados, cuándo volver..."
              />
            </div>
            <Button type="submit" className="justify-self-start">
              Guardar ficha
            </Button>
          </form>
        </CardContent>
      </Card>

      <div>
        <h2 className="mb-3 text-sm font-semibold text-muted-foreground">
          Historial de {firstName}
        </h2>
        {historial.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Sin otras {c.appointmentPlural} registradas.
          </p>
        ) : (
          <div className="grid gap-2">
            {historial.map((h) => (
              <Card key={h.id}>
                <CardContent className="p-4 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium capitalize">
                      {fmtDateTime(h.startsAt)}
                    </span>
                    <Link
                      href={`/panel/agenda/${h.id}`}
                      className="text-xs font-medium text-primary hover:underline"
                    >
                      abrir
                    </Link>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {h.serviceName} · {h.status}
                  </p>
                  {h.treatmentNotes && (
                    <p className="mt-2 text-xs">
                      <span className="font-semibold">Evolución:</span>{" "}
                      {h.treatmentNotes}
                    </p>
                  )}
                  {h.nextSteps && (
                    <p className="mt-1 text-xs">
                      <span className="font-semibold">Indicaciones:</span>{" "}
                      {h.nextSteps}
                    </p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
