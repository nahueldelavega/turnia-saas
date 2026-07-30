import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import {
  AlertCircle,
  CalendarClock,
  Clock,
  Layers,
  CalendarX2,
  MapPin,
  Phone,
  CheckCircle2,
  Hourglass,
} from "lucide-react";

import { db } from "@/db";
import { professionals, services } from "@/db/schema";
import { copyFor, type Vertical } from "@/lib/vertical";
import { getAvailableSlots } from "@/lib/availability";
import { money, initials, cap } from "@/lib/format";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ScrollToTop } from "@/components/scroll-to-top";
import { bookAction, joinWaitlist } from "./actions";

export const dynamic = "force-dynamic";

function StepBadge({ n }: { n: number }) {
  return (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
      {n}
    </span>
  );
}

export default async function PublicBooking({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: {
    taken?: string;
    error?: string;
    waitlisted?: string;
    wlerror?: string;
  };
}) {
  const [pro] = await db
    .select()
    .from(professionals)
    .where(eq(professionals.slug, params.slug))
    .limit(1);
  if (!pro) notFound();

  const c = copyFor(pro.vertical as Vertical);
  const svcs = await db
    .select()
    .from(services)
    .where(eq(services.professionalId, pro.id));

  const days = await getAvailableSlots({
    professionalId: pro.id,
    openHour: pro.openHour,
    closeHour: pro.closeHour,
    availability: pro.availability,
    days: 4,
  });

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
      {/* Cabecera con identidad del profesional */}
      <header className="flex items-center gap-4">
        <Avatar className="h-14 w-14">
          <AvatarFallback className="text-lg">
            {initials(pro.name)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            {c.label}
          </p>
          <h1 className="truncate text-2xl font-bold leading-tight">
            {pro.name}
          </h1>
          <p className="text-sm text-muted-foreground">{c.tagline}</p>
        </div>
      </header>

      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <Link
          href={`/${pro.slug}/ingresar`}
          className="font-medium text-primary hover:underline"
        >
          Ver mis {c.appointmentPlural}
        </Link>
        <Link href="/panel" className="text-muted-foreground hover:underline">
          Soy el profesional
        </Link>
      </div>

      {/* Perfil: bio + contacto/ubicación (si el profesional los cargó) */}
      {(pro.about || pro.address || pro.contactPhone) && (
        <div className="mt-6 space-y-3 rounded-lg border border-border bg-card p-4 shadow-soft">
          {pro.about && (
            <p className="text-sm text-muted-foreground">{pro.about}</p>
          )}
          {(pro.address || pro.contactPhone) && (
            <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
              {pro.address && (
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <MapPin className="h-4 w-4 shrink-0 text-primary" />
                  {pro.address}
                </span>
              )}
              {pro.contactPhone && (
                <a
                  href={`tel:${pro.contactPhone.replace(/\s/g, "")}`}
                  className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground"
                >
                  <Phone className="h-4 w-4 shrink-0 text-primary" />
                  {pro.contactPhone}
                </a>
              )}
            </div>
          )}
        </div>
      )}

      {(searchParams.taken ||
        searchParams.error ||
        searchParams.waitlisted ||
        searchParams.wlerror) && <ScrollToTop />}
      {searchParams.waitlisted && (
        <div className="mt-6 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ¡Listo! Quedaste en la lista de espera. Si se libera un lugar, te
          avisamos.
        </div>
      )}
      {searchParams.taken && (
        <div className="mt-6 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          Ese horario se acaba de ocupar. Elegí otro, por favor.
        </div>
      )}
      {(searchParams.error || searchParams.wlerror) && (
        <div className="mt-6 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {searchParams.wlerror
            ? "Para anotarte en la lista de espera, completá nombre y WhatsApp."
            : `Faltan datos. Completá ${c.service}, horario, nombre y WhatsApp.`}
        </div>
      )}

      <form
        action={bookAction.bind(null, pro.slug)}
        className="mt-8 space-y-6"
      >
        {/* Paso 1 — Servicio */}
        <section>
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <StepBadge n={1} /> Elegí un {c.service}
          </h2>
          {svcs.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">
              Este profesional todavía no publicó {c.servicePlural}.
            </p>
          ) : (
            <div className="mt-3 grid gap-2">
              {svcs.map((s) => (
                <label
                  key={s.id}
                  className="flex cursor-pointer items-center gap-3 rounded-lg border border-border bg-card p-4 shadow-soft transition-colors has-[:checked]:border-primary has-[:checked]:ring-1 has-[:checked]:ring-primary"
                >
                  <input
                    type="radio"
                    name="serviceId"
                    value={s.id}
                    required
                    className="h-4 w-4 accent-primary"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{s.name}</span>
                      {s.sessionsCount > 1 && (
                        <Badge variant="secondary">
                          <Layers className="h-3 w-3" />
                          {s.sessionsCount} {c.appointmentPlural}
                        </Badge>
                      )}
                    </div>
                    <span className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      {s.durationMin} min
                    </span>
                  </div>
                  <span className="shrink-0 font-semibold">
                    {money(s.priceCents)}
                  </span>
                </label>
              ))}
            </div>
          )}
        </section>

        {/* Paso 2 — Horario */}
        <section>
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <StepBadge n={2} /> Elegí un horario
          </h2>
          <div className="mt-3 space-y-4">
            {days.map((d) => (
              <Card key={d.date}>
                <CardContent className="p-4">
                  <p className="flex items-center gap-1.5 text-xs font-medium capitalize text-muted-foreground">
                    <CalendarClock className="h-3.5 w-3.5" />
                    {d.date}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {d.slots.map((sl) => (
                      <label
                        key={sl.iso}
                        className="cursor-pointer rounded-md border border-border bg-background px-3 py-1.5 text-sm font-medium transition-colors hover:border-primary has-[:checked]:border-primary has-[:checked]:bg-primary has-[:checked]:text-primary-foreground"
                      >
                        <input
                          type="radio"
                          name="startsAt"
                          value={sl.iso}
                          required
                          className="sr-only"
                        />
                        {sl.label}
                      </label>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
            {days.length === 0 && (
              <div className="flex items-center gap-2 rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
                <CalendarX2 className="h-4 w-4" />
                No hay horarios disponibles por ahora.
              </div>
            )}
          </div>
        </section>

        {/* Paso 3 — Datos */}
        <section>
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <StepBadge n={3} /> Tus datos
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="name">Nombre</Label>
              <Input
                id="name"
                name="name"
                required
                placeholder={`Nombre del ${c.client}`}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="phone">WhatsApp</Label>
              <Input
                id="phone"
                name="phone"
                required
                inputMode="tel"
                placeholder="Ej: 11 2345 6789"
              />
            </div>
          </div>
        </section>

        <Button type="submit" size="lg" className="w-full sm:w-auto">
          {c.bookCta}
        </Button>
      </form>

      {/* Lista de espera — recupero de cancelaciones (self-service) */}
      <section className="mt-10 rounded-xl border border-dashed border-border bg-card p-5 shadow-soft">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Hourglass className="h-4 w-4 text-primary" />
          ¿No encontrás horario que te sirva?
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Anotate en la lista de espera y te avisamos apenas se libere un lugar.
        </p>
        <form
          action={joinWaitlist.bind(null, pro.slug)}
          className="mt-4 grid gap-3"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="wl-name">Nombre</Label>
              <Input
                id="wl-name"
                name="name"
                required
                placeholder={`Nombre del ${c.client}`}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="wl-phone">WhatsApp</Label>
              <Input
                id="wl-phone"
                name="phone"
                required
                inputMode="tel"
                placeholder="Ej: 11 2345 6789"
              />
            </div>
          </div>
          {svcs.length > 0 && (
            <div className="grid gap-1.5">
              <Label htmlFor="wl-service">{cap(c.service)} (opcional)</Label>
              <select
                id="wl-service"
                name="serviceId"
                className="h-10 rounded-md border border-border bg-background px-3 text-sm"
              >
                <option value="">Cualquiera</option>
                {svcs.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="grid gap-1.5">
            <Label htmlFor="wl-note">Preferencias (opcional)</Label>
            <Textarea
              id="wl-note"
              name="note"
              rows={2}
              placeholder="Ej: prefiero mañanas o después de las 18h."
            />
          </div>
          <Button
            type="submit"
            variant="outline"
            className="justify-self-start"
          >
            Anotarme en la lista de espera
          </Button>
        </form>
      </section>

      <p className="mt-10 text-center text-xs text-muted-foreground">
        Reservas con <span className="font-semibold">Turnia</span>
      </p>
    </main>
  );
}
