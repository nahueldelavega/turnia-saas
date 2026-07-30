import { eq } from "drizzle-orm";
import { Users } from "lucide-react";

import { db } from "@/db";
import { appointments } from "@/db/schema";
import { copyFor, type Vertical } from "@/lib/vertical";
import { requireProfessional } from "@/lib/auth-tenant";
import { fmtDate, cap, initials } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const dynamic = "force-dynamic";

type Row = {
  name: string;
  phone: string;
  total: number;
  proximos: number;
  ultima: string;
};

export default async function Pacientes() {
  const { pro } = await requireProfessional();
  const c = copyFor(pro.vertical as Vertical);

  const appts = await db
    .select({
      phone: appointments.patientPhone,
      name: appointments.patientName,
      startsAt: appointments.startsAt,
      status: appointments.status,
    })
    .from(appointments)
    .where(eq(appointments.professionalId, pro.id));

  const now = new Date();
  const map = new Map<string, Row>();
  for (const a of appts) {
    const r =
      map.get(a.phone) ??
      { name: a.name, phone: a.phone, total: 0, proximos: 0, ultima: a.startsAt };
    r.name = a.name;
    if (a.status !== "cancelado") {
      r.total++;
      if (new Date(a.startsAt) >= now) r.proximos++;
    }
    if (a.startsAt > r.ultima) r.ultima = a.startsAt;
    map.set(a.phone, r);
  }
  const pacientes = [...map.values()].sort((a, b) =>
    b.ultima.localeCompare(a.ultima),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={cap(c.clientPlural)}
        description={`Tu cartera de ${c.clientPlural}.`}
      />

      {pacientes.length === 0 ? (
        <EmptyState
          Icon={Users}
          title={`Sin ${c.clientPlural} todavía`}
          description={`Cuando alguien reserve, vas a ver acá su ficha con historial y próximas ${c.appointmentPlural}.`}
        />
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>{cap(c.client)}</TableHead>
                <TableHead className="hidden sm:table-cell">WhatsApp</TableHead>
                <TableHead className="text-center">
                  {cap(c.appointmentPlural)}
                </TableHead>
                <TableHead className="text-center">Próximas</TableHead>
                <TableHead className="text-right">Última visita</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pacientes.map((p) => (
                <TableRow key={p.phone}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-9 w-9">
                        <AvatarFallback className="text-xs">
                          {initials(p.name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="font-medium">{p.name}</p>
                        <p className="text-xs text-muted-foreground sm:hidden">
                          {p.phone}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground sm:table-cell">
                    {p.phone}
                  </TableCell>
                  <TableCell className="text-center font-medium">
                    {p.total}
                  </TableCell>
                  <TableCell className="text-center">
                    {p.proximos > 0 ? (
                      <Badge variant="success">{p.proximos}</Badge>
                    ) : (
                      <span className="text-muted-foreground">0</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground">
                    {fmtDate(p.ultima)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
