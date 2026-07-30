import Link from "next/link";
import { eq } from "drizzle-orm";
import {
  CalendarCheck,
  CalendarClock,
  Wallet,
  CircleSlash,
  Users,
  ArrowRight,
  CalendarX2,
  Hourglass,
  Repeat,
} from "lucide-react";

import { db } from "@/db";
import { services, appointments } from "@/db/schema";
import { copyFor, type Vertical } from "@/lib/vertical";
import { requireProfessional } from "@/lib/auth-tenant";
import { getTenantMetrics } from "@/lib/metrics";
import { isFreed } from "@/lib/appointment";
import { money, fmtShort, cap, initials } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState } from "@/components/empty-state";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const { pro } = await requireProfessional();

  const c = copyFor(pro.vertical as Vertical);
  const m = await getTenantMetrics(pro.id);

  const now = new Date();
  const proximos = (
    await db
      .select({
        startsAt: appointments.startsAt,
        status: appointments.status,
        patientName: appointments.patientName,
        serviceName: services.name,
      })
      .from(appointments)
      .innerJoin(services, eq(appointments.serviceId, services.id))
      .where(eq(appointments.professionalId, pro.id))
  )
    .filter((r) => !isFreed(r.status) && new Date(r.startsAt) >= now)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    .slice(0, 6);

  const cards = [
    {
      label: `${cap(c.appointmentPlural)} hoy`,
      value: String(m.turnosHoy),
      Icon: CalendarCheck,
      accent: true,
    },
    { label: "Próximos 7 días", value: String(m.proximos7), Icon: CalendarClock },
    {
      label: "Ingresos del mes (est.)",
      value: money(m.ingresosMesCents),
      Icon: Wallet,
    },
    {
      label: "Cancelaciones (mes)",
      value: String(m.cancelacionesMes),
      Icon: CircleSlash,
    },
    { label: "En lista de espera", value: String(m.enEspera), Icon: Hourglass },
    {
      label: "Recuperado",
      value: money(m.ingresoRecuperadoCents),
      Icon: Repeat,
      accent: true,
    },
    { label: cap(c.clientPlural), value: String(m.pacientes), Icon: Users },
  ];

  return (
    <div className="space-y-8">
      <PageHeader title="Dashboard" description="Un vistazo a tu actividad." />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
        {cards.map((card) => (
          <StatCard key={card.label} {...card} />
        ))}
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle className="text-base">
            Próximas {c.appointmentPlural}
          </CardTitle>
          <Link
            href="/panel/agenda"
            className="flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            Ver agenda <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </CardHeader>
        <CardContent>
          {proximos.length === 0 ? (
            <EmptyState
              Icon={CalendarX2}
              title={`No hay ${c.appointmentPlural} próximas`}
              description="Cuando entren nuevas reservas las vas a ver acá."
            />
          ) : (
            <ul className="divide-y divide-border">
              {proximos.map((r, i) => (
                <li
                  key={i}
                  className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <Avatar className="h-9 w-9">
                    <AvatarFallback className="text-xs">
                      {initials(r.patientName)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {r.patientName}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {r.serviceName}
                    </p>
                  </div>
                  <div className="hidden text-right text-xs text-muted-foreground sm:block">
                    <span className="capitalize">{fmtShort(r.startsAt)}</span>
                  </div>
                  <StatusBadge status={r.status} />
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
