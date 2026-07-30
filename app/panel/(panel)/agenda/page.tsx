import Link from "next/link";
import { eq } from "drizzle-orm";
import { CalendarX2, FileText, Phone } from "lucide-react";

import { db } from "@/db";
import { services, appointments } from "@/db/schema";
import { copyFor, type Vertical } from "@/lib/vertical";
import { requireProfessional } from "@/lib/auth-tenant";
import { fmtShort, fmtTime, cap } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { StatusSelect } from "@/components/panel/status-select";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { setStatus } from "../../actions";

export const dynamic = "force-dynamic";

type Row = {
  id: string;
  startsAt: string;
  status: string;
  patientName: string;
  patientPhone: string;
  sessionNumber: number;
  serviceName: string;
  sessionsCount: number;
};

// Timestamp (ms) de la medianoche local de una fecha ISO. Sirve como clave de día
// coherente con cómo se generan los slots (hora local del servidor, ver lib/availability).
const dayKey = (iso: string) => {
  const d = new Date(iso);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

const dayLabel = (ms: number) => {
  const today = startOfToday();
  const oneDay = 86_400_000;
  if (ms === today) return "Hoy";
  if (ms === today + oneDay) return "Mañana";
  return cap(
    new Date(ms).toLocaleDateString("es-AR", {
      weekday: "long",
      day: "numeric",
      month: "long",
    }),
  );
};

export default async function Agenda() {
  const { pro } = await requireProfessional();
  const c = copyFor(pro.vertical as Vertical);

  const rows: Row[] = (
    await db
      .select({
        id: appointments.id,
        startsAt: appointments.startsAt,
        status: appointments.status,
        patientName: appointments.patientName,
        patientPhone: appointments.patientPhone,
        sessionNumber: appointments.sessionNumber,
        serviceName: services.name,
        sessionsCount: services.sessionsCount,
      })
      .from(appointments)
      .innerJoin(services, eq(appointments.serviceId, services.id))
      .where(eq(appointments.professionalId, pro.id))
  )
    // Los "reprogramado" son marcadores de hueco liberado → viven en Recupero,
    // no en la agenda.
    .filter((r) => r.status !== "reprogramado");

  const today = startOfToday();

  // Próximos: de hoy en adelante, ascendente y agrupados por día.
  const upcoming = rows
    .filter((r) => dayKey(r.startsAt) >= today)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));

  const groups: { key: number; rows: Row[] }[] = [];
  for (const r of upcoming) {
    const k = dayKey(r.startsAt);
    const last = groups[groups.length - 1];
    if (last && last.key === k) last.rows.push(r);
    else groups.push({ key: k, rows: [r] });
  }

  // Pasados: más reciente primero, colapsados.
  const past = rows
    .filter((r) => dayKey(r.startsAt) < today)
    .sort((a, b) => b.startsAt.localeCompare(a.startsAt));

  const empty = rows.length === 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Agenda"
        description={`Gestioná el estado de cada ${c.appointment} y abrí su ficha.`}
      />

      {empty ? (
        <EmptyState
          Icon={CalendarX2}
          title={`Sin ${c.appointmentPlural} todavía`}
          description={`Las reservas de tus ${c.clientPlural} van a aparecer en esta agenda.`}
        />
      ) : (
        <div className="space-y-8">
          {groups.length === 0 ? (
            <EmptyState
              Icon={CalendarX2}
              title="Sin turnos próximos"
              description={`No hay ${c.appointmentPlural} de hoy en adelante. Los pasados están más abajo.`}
            />
          ) : (
            groups.map((g) => (
              <section key={g.key} className="space-y-3">
                <div className="flex items-baseline justify-between px-1">
                  <h2 className="text-sm font-semibold text-foreground">
                    {dayLabel(g.key)}
                  </h2>
                  <span className="text-xs text-muted-foreground">
                    {g.rows.length}{" "}
                    {g.rows.length === 1 ? c.appointment : c.appointmentPlural}
                  </span>
                </div>
                <AppointmentTable rows={g.rows} c={c} timeOnly />
              </section>
            ))
          )}

          {past.length > 0 && (
            <details className="group">
              <summary className="cursor-pointer list-none px-1 text-sm font-medium text-muted-foreground hover:text-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <span className="transition-transform group-open:rotate-90">
                    ›
                  </span>
                  Turnos pasados ({past.length})
                </span>
              </summary>
              <div className="mt-3">
                <AppointmentTable rows={past} c={c} />
              </div>
            </details>
          )}
        </div>
      )}
    </div>
  );
}

function AppointmentTable({
  rows,
  c,
  timeOnly = false,
}: {
  rows: Row[];
  c: ReturnType<typeof copyFor>;
  timeOnly?: boolean;
}) {
  return (
    <Card className="overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Cuándo</TableHead>
            <TableHead>{cap(c.client)}</TableHead>
            <TableHead className="hidden sm:table-cell">
              {cap(c.service)}
            </TableHead>
            <TableHead>Estado</TableHead>
            <TableHead className="text-right">Ficha</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.id}>
              <TableCell className="whitespace-nowrap capitalize text-muted-foreground">
                {timeOnly ? `${fmtTime(r.startsAt)} hs` : fmtShort(r.startsAt)}
              </TableCell>
              <TableCell>
                <p className="font-medium text-foreground">{r.patientName}</p>
                <p className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Phone className="h-3 w-3" />
                  {r.patientPhone}
                </p>
                <p className="text-xs text-muted-foreground sm:hidden">
                  {r.serviceName}
                </p>
              </TableCell>
              <TableCell className="hidden sm:table-cell">
                {r.serviceName}
                {r.sessionsCount > 1 && (
                  <span className="block text-xs text-muted-foreground">
                    {c.appointment} {r.sessionNumber}/{r.sessionsCount}
                  </span>
                )}
              </TableCell>
              <TableCell>
                <StatusSelect id={r.id} value={r.status} action={setStatus} />
              </TableCell>
              <TableCell className="text-right">
                <Button asChild variant="ghost" size="sm">
                  <Link href={`/panel/agenda/${r.id}`}>
                    <FileText className="h-4 w-4" />
                    <span className="hidden sm:inline">Ficha</span>
                  </Link>
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}
