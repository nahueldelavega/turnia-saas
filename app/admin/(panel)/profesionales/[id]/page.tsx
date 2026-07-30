import Link from "next/link";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Eye,
  KeyRound,
  PauseCircle,
  PlayCircle,
  Sparkles,
  Users,
  XCircle,
  ExternalLink,
} from "lucide-react";

import { db } from "@/db";
import { professionals, services, appointments } from "@/db/schema";
import { copyFor, type Vertical } from "@/lib/vertical";
import { money, fmtDate, initials, cap } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { SubStatusBadge } from "@/components/admin/sub-status-badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  updateSubscription,
  setSubStatus,
  impersonate,
  resetPassword,
} from "../../../actions";

export const dynamic = "force-dynamic";

const selectCls =
  "flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

export default async function ProfesionalDetalle({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { created?: string; saved?: string; reset?: string; error?: string };
}) {
  const [pro] = await db
    .select()
    .from(professionals)
    .where(eq(professionals.id, params.id))
    .limit(1);
  if (!pro) notFound();

  const c = copyFor(pro.vertical as Vertical);

  const svcs = await db
    .select({ id: services.id })
    .from(services)
    .where(eq(services.professionalId, pro.id));
  const appts = await db
    .select({ phone: appointments.patientPhone, status: appointments.status })
    .from(appointments)
    .where(eq(appointments.professionalId, pro.id));
  const pacientes = new Set(
    appts.filter((a) => a.status !== "cancelado").map((a) => a.phone),
  ).size;

  const flash = cookies().get("turnia_newpwd")?.value ?? "";
  const [flashWho, flashPwd] = flash.split("|");

  const renewsValue = pro.renewsAt ? pro.renewsAt.slice(0, 10) : "";

  const quick = (status: string, Icon: typeof PlayCircle, label: string) => (
    <form action={setSubStatus}>
      <input type="hidden" name="id" value={pro.id} />
      <input type="hidden" name="status" value={status} />
      <Button
        type="submit"
        variant="outline"
        size="sm"
        disabled={pro.subStatus === status}
      >
        <Icon className="h-4 w-4" />
        {label}
      </Button>
    </form>
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6">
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

      {(searchParams.created || searchParams.reset) && flashPwd && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          <p className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="h-4 w-4" />
            {searchParams.created ? "Profesional creado" : "Contraseña restablecida"}
          </p>
          <p className="mt-1">
            Contraseña temporal{flashWho && flashWho !== "reset" ? ` para ${flashWho}` : ""}:{" "}
            <code className="rounded bg-emerald-100 px-1.5 py-0.5 font-mono font-semibold">
              {flashPwd}
            </code>
            . Entregásela al profesional; no se vuelve a mostrar.
          </p>
        </div>
      )}
      {searchParams.saved && (
        <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          Suscripción actualizada.
        </div>
      )}

      {/* Cabecera */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar className="h-14 w-14">
            <AvatarFallback className="text-lg">{initials(pro.name)}</AvatarFallback>
          </Avatar>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold">{pro.name}</h1>
              <SubStatusBadge status={pro.subStatus} />
            </div>
            <p className="text-sm text-muted-foreground">
              {c.label} · plan {pro.plan} · alta{" "}
              {fmtDate(pro.createdAt.toISOString())}
            </p>
            <Link
              href={`/${pro.slug}`}
              target="_blank"
              className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              /{pro.slug} <ExternalLink className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </div>

      {/* Acciones rápidas */}
      <div className="flex flex-wrap gap-2">
        <form action={impersonate}>
          <input type="hidden" name="id" value={pro.id} />
          <Button type="submit" size="sm">
            <Eye className="h-4 w-4" />
            Entrar al panel
          </Button>
        </form>
        {quick("activa", PlayCircle, "Activar")}
        {quick("pausada", PauseCircle, "Pausar")}
        {quick("cancelada", XCircle, "Cancelar")}
        <form action={resetPassword}>
          <input type="hidden" name="id" value={pro.id} />
          <Button type="submit" variant="outline" size="sm">
            <KeyRound className="h-4 w-4" />
            Reset contraseña
          </Button>
        </form>
      </div>

      {/* Uso */}
      <div className="grid grid-cols-3 gap-3">
        <StatCard label={cap(c.servicePlural)} value={String(svcs.length)} Icon={Sparkles} />
        <StatCard label={cap(c.clientPlural)} value={String(pacientes)} Icon={Users} />
        <StatCard
          label={cap(c.appointmentPlural)}
          value={String(appts.length)}
          Icon={CalendarDays}
        />
      </div>

      {/* Editar suscripción */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Suscripción</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={updateSubscription} className="grid gap-4 sm:grid-cols-2">
            <input type="hidden" name="id" value={pro.id} />
            <div className="grid gap-1.5">
              <Label htmlFor="plan">Plan</Label>
              <select id="plan" name="plan" className={selectCls} defaultValue={pro.plan}>
                <option value="pro">Pro</option>
                <option value="free">Free</option>
              </select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="subStatus">Estado</Label>
              <select
                id="subStatus"
                name="subStatus"
                className={selectCls}
                defaultValue={pro.subStatus}
              >
                <option value="trial">Trial</option>
                <option value="activa">Activa</option>
                <option value="pausada">Pausada</option>
                <option value="cancelada">Cancelada</option>
              </select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="price">Abono mensual ($)</Label>
              <Input
                id="price"
                name="price"
                type="number"
                min={0}
                step="100"
                defaultValue={pro.priceCents / 100}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="renewsAt">Próxima renovación</Label>
              <Input
                id="renewsAt"
                name="renewsAt"
                type="date"
                defaultValue={renewsValue}
              />
            </div>
            <Button type="submit" className="justify-self-start sm:col-span-2">
              Guardar cambios
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
