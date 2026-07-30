import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { eq } from "drizzle-orm";
import { AlertCircle, ArrowLeft, MessageCircle } from "lucide-react";

import { db } from "@/db";
import { professionals, appointments } from "@/db/schema";
import { copyFor, type Vertical } from "@/lib/vertical";
import { getClientPhone } from "@/lib/session";
import { initials } from "@/lib/format";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { clientLogin } from "../mis-turnos/actions";

export const dynamic = "force-dynamic";

export default async function Ingresar({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: { error?: string };
}) {
  const [pro] = await db
    .select()
    .from(professionals)
    .where(eq(professionals.slug, params.slug))
    .limit(1);
  if (!pro) notFound();

  if (getClientPhone(params.slug)) redirect(`/${params.slug}/mis-turnos`);

  const c = copyFor(pro.vertical as Vertical);

  const rows = await db
    .select({ phone: appointments.patientPhone })
    .from(appointments)
    .where(eq(appointments.professionalId, pro.id));
  const ejemplos = [...new Set(rows.map((r) => r.phone))].slice(0, 3);

  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-12">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center text-center">
          <Avatar className="h-14 w-14">
            <AvatarFallback className="text-lg">
              {initials(pro.name)}
            </AvatarFallback>
          </Avatar>
          <p className="mt-3 text-xs font-semibold uppercase tracking-widest text-primary">
            {pro.name}
          </p>
          <h1 className="mt-1 text-2xl font-bold">Mis {c.appointmentPlural}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Ingresá con tu WhatsApp para ver y gestionar tus{" "}
            {c.appointmentPlural}.
          </p>
        </div>

        <Card className="mt-6">
          <CardContent className="p-5">
            {searchParams.error && (
              <div className="mb-4 flex items-center gap-2 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                Ingresá un número de WhatsApp.
              </div>
            )}

            <form
              action={clientLogin.bind(null, pro.slug)}
              className="grid gap-4"
            >
              <div className="grid gap-1.5">
                <Label htmlFor="phone">Tu WhatsApp</Label>
                <Input
                  id="phone"
                  name="phone"
                  required
                  inputMode="tel"
                  defaultValue={ejemplos[0] ?? ""}
                  placeholder="Ej: 11 2345 6789"
                />
              </div>
              <Button type="submit" className="w-full">
                <MessageCircle className="h-4 w-4" />
                Ingresar
              </Button>
            </form>
          </CardContent>
        </Card>

        {ejemplos.length > 0 && (
          <p className="mt-4 text-center text-xs text-muted-foreground">
            Demo: probá con {ejemplos.join(" · ")}
          </p>
        )}

        <div className="mt-6 text-center">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="text-muted-foreground"
          >
            <Link href={`/${pro.slug}`}>
              <ArrowLeft className="h-4 w-4" />
              Reservar un nuevo {c.appointment}
            </Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
