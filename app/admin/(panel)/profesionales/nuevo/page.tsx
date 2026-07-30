import Link from "next/link";
import { AlertCircle, ArrowLeft } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createProfessional } from "../../../actions";

export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  datos: "Completá nombre, slug y email del dueño.",
  slug: "El slug solo admite minúsculas, números y guiones (y no puede ser reservado).",
  slug_dup: "Ya existe un profesional con ese slug.",
  vertical: "Elegí un rubro válido.",
  auth: "No se pudo crear el usuario dueño. Revisá el email.",
};

const selectCls =
  "flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

export default function NuevoProfesional({
  searchParams,
}: {
  searchParams: { error?: string };
}) {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Button
        asChild
        variant="ghost"
        size="sm"
        className="-ml-2 text-muted-foreground"
      >
        <Link href="/admin/profesionales">
          <ArrowLeft className="h-4 w-4" />
          Volver
        </Link>
      </Button>

      <PageHeader
        title="Nuevo profesional"
        description="Se crea el negocio y su usuario dueño. Vas a recibir una contraseña temporal para entregarle."
      />

      {searchParams.error && (
        <div className="flex items-center gap-2 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {ERRORS[searchParams.error] ?? "Revisá los datos."}
        </div>
      )}

      <Card>
        <CardContent className="p-5">
          <form action={createProfessional} className="grid gap-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5 sm:col-span-2">
                <Label htmlFor="name">Nombre del negocio</Label>
                <Input id="name" name="name" required placeholder="Ej: Estudio Bella" />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="slug">Slug (URL pública)</Label>
                <Input id="slug" name="slug" required placeholder="estudio-bella" />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="vertical">Rubro</Label>
                <select id="vertical" name="vertical" className={selectCls} defaultValue="kine">
                  <option value="kine">Kinesiología</option>
                  <option value="estetica">Estética</option>
                </select>
              </div>
              <div className="grid gap-1.5 sm:col-span-2">
                <Label htmlFor="ownerEmail">Email del dueño</Label>
                <Input
                  id="ownerEmail"
                  name="ownerEmail"
                  type="email"
                  required
                  placeholder="dueño@email.com"
                />
              </div>
            </div>

            <div className="h-px bg-border" />

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="plan">Plan</Label>
                <select id="plan" name="plan" className={selectCls} defaultValue="pro">
                  <option value="pro">Pro</option>
                  <option value="free">Free</option>
                </select>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="subStatus">Estado de suscripción</Label>
                <select id="subStatus" name="subStatus" className={selectCls} defaultValue="trial">
                  <option value="trial">Trial</option>
                  <option value="activa">Activa</option>
                  <option value="pausada">Pausada</option>
                  <option value="cancelada">Cancelada</option>
                </select>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="price">Abono mensual ($)</Label>
                <Input id="price" name="price" type="number" min={0} step="100" defaultValue={15000} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1.5">
                  <Label htmlFor="openHour">Abre (hs)</Label>
                  <Input id="openHour" name="openHour" type="number" min={0} max={23} defaultValue={9} />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="closeHour">Cierra (hs)</Label>
                  <Input id="closeHour" name="closeHour" type="number" min={1} max={24} defaultValue={18} />
                </div>
              </div>
            </div>

            <Button type="submit" className="justify-self-start">
              Crear profesional
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
