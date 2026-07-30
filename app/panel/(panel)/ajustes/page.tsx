import { CalendarClock, CheckCircle2, MapPin } from "lucide-react";

import { copyFor, type Vertical } from "@/lib/vertical";
import { requireProfessional } from "@/lib/auth-tenant";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AvailabilityEditor } from "@/components/panel/availability-editor";
import { saveProfile } from "../../actions";

export const dynamic = "force-dynamic";

export default async function Ajustes({
  searchParams,
}: {
  searchParams: { saved?: string };
}) {
  const { pro } = await requireProfessional();
  const c = copyFor(pro.vertical as Vertical);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ajustes"
        description="Configurá tu disponibilidad y los datos que ven tus pacientes."
      />

      {searchParams.saved && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {searchParams.saved === "perfil"
            ? "Perfil actualizado."
            : "Disponibilidad actualizada."}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Disponibilidad */}
        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarClock className="h-4 w-4 text-primary" />
              Disponibilidad horaria
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Marcá los días que atendés y en qué franjas. Podés agregar más de
              una franja por día (por ejemplo, mañana y tarde). Los turnos que ve
              tu {c.client} se generan a partir de esto.
            </p>
          </CardHeader>
          <CardContent>
            <AvailabilityEditor initial={pro.availability} />
          </CardContent>
        </Card>

        {/* Perfil público */}
        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <MapPin className="h-4 w-4 text-primary" />
              Perfil público
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Datos de contacto y ubicación que aparecen en tu página de
              reservas.
            </p>
          </CardHeader>
          <CardContent>
            <form action={saveProfile} className="grid gap-4">
              <div className="grid gap-1.5">
                <Label htmlFor="contactPhone">WhatsApp / teléfono</Label>
                <Input
                  id="contactPhone"
                  name="contactPhone"
                  inputMode="tel"
                  defaultValue={pro.contactPhone ?? ""}
                  placeholder="Ej: +54 9 11 2345 6789"
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="address">Dirección / zona</Label>
                <Input
                  id="address"
                  name="address"
                  defaultValue={pro.address ?? ""}
                  placeholder="Ej: Av. Corrientes 1234, CABA"
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="about">Sobre vos / el estudio</Label>
                <Textarea
                  id="about"
                  name="about"
                  rows={4}
                  defaultValue={pro.about ?? ""}
                  placeholder={`Una breve descripción para tus ${c.clientPlural}.`}
                />
              </div>
              <Button type="submit" className="justify-self-start">
                Guardar perfil
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
