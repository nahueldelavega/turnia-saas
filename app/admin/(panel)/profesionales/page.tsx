import Link from "next/link";
import { Building2, Plus, Search } from "lucide-react";

import { db } from "@/db";
import { professionals } from "@/db/schema";
import { copyFor, type Vertical } from "@/lib/vertical";
import { money, fmtDate, initials } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { SubStatusBadge } from "@/components/admin/sub-status-badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const dynamic = "force-dynamic";

export default async function Profesionales({
  searchParams,
}: {
  searchParams: { q?: string };
}) {
  const q = (searchParams.q ?? "").trim().toLowerCase();
  const all = await db
    .select()
    .from(professionals)
    .orderBy(professionals.createdAt);

  const pros = q
    ? all.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.slug.toLowerCase().includes(q) ||
          p.subStatus.toLowerCase().includes(q) ||
          p.vertical.toLowerCase().includes(q),
      )
    : all;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profesionales"
        description="Todos los clientes de Turnia y su suscripción."
      >
        <Button asChild>
          <Link href="/admin/profesionales/nuevo">
            <Plus className="h-4 w-4" />
            Nuevo
          </Link>
        </Button>
      </PageHeader>

      <form className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          name="q"
          defaultValue={searchParams.q ?? ""}
          placeholder="Buscar por nombre, slug, estado…"
          className="pl-9"
        />
      </form>

      {pros.length === 0 ? (
        <EmptyState
          Icon={Building2}
          title={q ? "Sin resultados" : "Todavía no hay profesionales"}
          description={
            q
              ? "Probá con otro término de búsqueda."
              : "Dá de alta tu primer profesional para empezar."
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Profesional</TableHead>
                <TableHead className="hidden sm:table-cell">Plan</TableHead>
                <TableHead>Suscripción</TableHead>
                <TableHead className="hidden text-right sm:table-cell">
                  Abono
                </TableHead>
                <TableHead className="hidden text-right md:table-cell">
                  Alta
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pros.map((p) => {
                const c = copyFor(p.vertical as Vertical);
                return (
                  <TableRow key={p.id} className="cursor-pointer">
                    <TableCell>
                      <Link
                        href={`/admin/profesionales/${p.id}`}
                        className="flex items-center gap-3"
                      >
                        <Avatar className="h-9 w-9">
                          <AvatarFallback className="text-xs">
                            {initials(p.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="font-medium">{p.name}</p>
                          <p className="text-xs text-muted-foreground">
                            /{p.slug} · {c.label}
                          </p>
                        </div>
                      </Link>
                    </TableCell>
                    <TableCell className="hidden capitalize text-muted-foreground sm:table-cell">
                      {p.plan}
                    </TableCell>
                    <TableCell>
                      <SubStatusBadge status={p.subStatus} />
                    </TableCell>
                    <TableCell className="hidden text-right sm:table-cell">
                      {money(p.priceCents)}
                    </TableCell>
                    <TableCell className="hidden text-right text-muted-foreground md:table-cell">
                      {fmtDate(p.createdAt.toISOString())}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
