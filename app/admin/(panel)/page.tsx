import Link from "next/link";
import { eq } from "drizzle-orm";
import { ArrowRight, Building2, CheckCircle2, Clock, Wallet } from "lucide-react";

import { db } from "@/db";
import { professionals, appointments } from "@/db/schema";
import { copyFor, type Vertical } from "@/lib/vertical";
import { money, fmtDate, initials } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { SubStatusBadge } from "@/components/admin/sub-status-badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const pros = await db.select().from(professionals).orderBy(professionals.createdAt);
  const appts = await db
    .select({ startsAt: appointments.startsAt, status: appointments.status })
    .from(appointments);

  const activos = pros.filter((p) => p.subStatus === "activa");
  const trials = pros.filter((p) => p.subStatus === "trial");
  const mrrCents = activos.reduce((acc, p) => acc + p.priceCents, 0);

  const now = new Date();
  const monthKey = `${now.getFullYear()}-${now.getMonth()}`;
  const turnosMes = appts.filter((a) => {
    const d = new Date(a.startsAt);
    return (
      a.status !== "cancelado" && `${d.getFullYear()}-${d.getMonth()}` === monthKey
    );
  }).length;

  const recientes = [...pros]
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .slice(0, 5);

  const cards = [
    { label: "Profesionales", value: String(pros.length), Icon: Building2, accent: true },
    { label: "Suscripciones activas", value: String(activos.length), Icon: CheckCircle2 },
    { label: "MRR estimado", value: money(mrrCents), Icon: Wallet },
    { label: "En trial", value: String(trials.length), Icon: Clock },
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        title="Resumen"
        description="Estado general del negocio Turnia."
      >
        <Button asChild>
          <Link href="/admin/profesionales/nuevo">Nuevo profesional</Link>
        </Button>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((card) => (
          <StatCard key={card.label} {...card} />
        ))}
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle className="text-base">Altas recientes</CardTitle>
          <Link
            href="/admin/profesionales"
            className="flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            Ver todos <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </CardHeader>
        <CardContent>
          <ul className="divide-y divide-border">
            {recientes.map((p) => {
              const c = copyFor(p.vertical as Vertical);
              return (
                <li key={p.id}>
                  <Link
                    href={`/admin/profesionales/${p.id}`}
                    className="-mx-2 flex items-center gap-3 rounded-md px-2 py-3 hover:bg-muted/50"
                  >
                    <Avatar className="h-9 w-9">
                      <AvatarFallback className="text-xs">
                        {initials(p.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{p.name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {c.label} · alta {fmtDate(p.createdAt.toISOString())}
                      </p>
                    </div>
                    <span className="hidden text-sm text-muted-foreground sm:block">
                      {money(p.priceCents)}/mes
                    </span>
                    <SubStatusBadge status={p.subStatus} />
                  </Link>
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
