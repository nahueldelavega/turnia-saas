import { eq } from "drizzle-orm";
import { Clock, Layers, Plus, Sparkles, Trash2 } from "lucide-react";

import { db } from "@/db";
import { services } from "@/db/schema";
import { copyFor, type Vertical } from "@/lib/vertical";
import { requireProfessional } from "@/lib/auth-tenant";
import { money, cap } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createService, deleteService } from "../../actions";

export const dynamic = "force-dynamic";

export default async function Servicios() {
  const { pro } = await requireProfessional();
  const c = copyFor(pro.vertical as Vertical);

  const svcs = await db
    .select()
    .from(services)
    .where(eq(services.professionalId, pro.id));

  return (
    <div className="space-y-6">
      <PageHeader
        title={cap(c.servicePlural)}
        description={`Definí tus ${c.servicePlural}. Los paquetes (más de 1 ${c.appointment}) son tratamientos seriados.`}
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-2">
          {svcs.length === 0 ? (
            <EmptyState
              Icon={Sparkles}
              title={`Todavía no cargaste ${c.servicePlural}`}
              description={`Agregá tu primer ${c.service} en el formulario para que tus ${c.clientPlural} puedan reservarlo.`}
            />
          ) : (
            svcs.map((s) => (
              <Card key={s.id}>
                <CardContent className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium">{s.name}</p>
                      {s.sessionsCount > 1 && (
                        <Badge variant="secondary">
                          <Layers className="h-3 w-3" />
                          Paquete x{s.sessionsCount}
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {s.durationMin} min
                      </span>
                      <span className="font-medium text-foreground">
                        {money(s.priceCents)}
                      </span>
                    </p>
                  </div>
                  <form action={deleteService}>
                    <input type="hidden" name="id" value={s.id} />
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-muted-foreground hover:text-destructive"
                      aria-label={`Eliminar ${s.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </form>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        <Card className="h-fit lg:sticky lg:top-6">
          <CardHeader>
            <CardTitle className="text-base">Nuevo {c.service}</CardTitle>
          </CardHeader>
          <CardContent>
            <form action={createService} className="grid gap-4">
              <div className="grid gap-1.5">
                <Label htmlFor="name">Nombre</Label>
                <Input
                  id="name"
                  name="name"
                  required
                  placeholder={`Nombre del ${c.service}`}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1.5">
                  <Label htmlFor="durationMin">Duración (min)</Label>
                  <Input
                    id="durationMin"
                    name="durationMin"
                    type="number"
                    min={5}
                    defaultValue={45}
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="price">Precio ($)</Label>
                  <Input
                    id="price"
                    name="price"
                    type="number"
                    min={0}
                    step="100"
                    defaultValue={8000}
                  />
                </div>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="sessionsCount">
                  {cap(c.appointmentPlural)} (1 = simple)
                </Label>
                <Input
                  id="sessionsCount"
                  name="sessionsCount"
                  type="number"
                  min={1}
                  defaultValue={1}
                />
              </div>
              <Button type="submit">
                <Plus className="h-4 w-4" />
                Agregar {c.service}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
