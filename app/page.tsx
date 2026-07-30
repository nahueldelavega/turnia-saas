import Link from "next/link";
import {
  CalendarCheck,
  Stethoscope,
  Sparkles,
  ArrowRight,
  MessageCircle,
  Repeat,
  ClipboardList,
} from "lucide-react";

import { db } from "@/db";
import { professionals } from "@/db/schema";
import { copyFor, type Vertical } from "@/lib/vertical";
import { initials } from "@/lib/format";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const dynamic = "force-dynamic";

const VERTICAL_ICON: Record<Vertical, typeof Stethoscope> = {
  kine: Stethoscope,
  estetica: Sparkles,
};

const FEATURES = [
  {
    Icon: CalendarCheck,
    title: "Agenda online",
    desc: "Tus pacientes reservan solos, 24/7, sin idas y vueltas por WhatsApp.",
  },
  {
    Icon: MessageCircle,
    title: "Recordatorios por WhatsApp",
    desc: "Confirmaciones y avisos automáticos para que dejen de faltar.",
  },
  {
    Icon: ClipboardList,
    title: "Tratamientos seriados",
    desc: "Paquetes de varias sesiones con seguimiento y ficha por sesión.",
  },
  {
    Icon: Repeat,
    title: "Recupero de cancelaciones",
    desc: "Cuando alguien cancela, el hueco se vuelve a ofrecer solo.",
  },
];

export default async function Home() {
  const pros = await db
    .select()
    .from(professionals)
    .orderBy(professionals.slug);

  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <div className="flex items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <CalendarCheck className="h-5 w-5" />
        </span>
        <span className="text-lg font-bold tracking-tight">Turnia</span>
        <Badge variant="secondary" className="ml-1">
          MVP de ejemplo
        </Badge>
      </div>

      <h1 className="mt-8 text-3xl font-bold tracking-tight sm:text-4xl">
        La agenda que ordena tu consultorio y te llena los turnos.
      </h1>
      <p className="mt-4 max-w-xl text-lg text-muted-foreground">
        Turnia es el sistema de turnos pensado para{" "}
        <span className="font-medium text-foreground">
          kinesiología y estética
        </span>
        : reservas online, recordatorios por WhatsApp y menos ausencias. Cada
        rubro, con su identidad y su forma de hablar.
      </p>

      {/* Propuesta de valor */}
      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        {FEATURES.map((f) => (
          <div key={f.title} className="flex gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <f.Icon className="h-5 w-5" />
            </span>
            <div>
              <p className="font-semibold">{f.title}</p>
              <p className="mt-0.5 text-sm text-muted-foreground">{f.desc}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Demo: reservar como paciente */}
      <div className="mt-14 rounded-xl border border-border bg-card p-6 shadow-soft">
        <h2 className="text-sm font-semibold uppercase tracking-widest text-primary">
          Probá la demo
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Reservá un turno como lo haría un paciente en cada rubro:
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {pros.map((p) => {
            const c = copyFor(p.vertical as Vertical);
            const Icon = VERTICAL_ICON[p.vertical as Vertical] ?? Sparkles;
            return (
              <div key={p.id} data-theme={p.vertical}>
                <Card className="flex h-full flex-col">
                  <CardContent className="flex flex-1 flex-col p-4">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback>{initials(p.name)}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">
                          {p.name}
                        </p>
                        <p className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Icon className="h-3 w-3" />
                          {c.label}
                        </p>
                      </div>
                    </div>
                    <Button asChild size="sm" className="mt-4 justify-between">
                      <Link href={`/${p.slug}`}>
                        Reservar {c.appointment}
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              </div>
            );
          })}
        </div>
      </div>

      <p className="mt-14 text-center text-xs text-muted-foreground">
        Hecho con Turnia · Turnos para kinesiología y estética
      </p>
    </main>
  );
}
