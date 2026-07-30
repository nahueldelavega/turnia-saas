import Link from "next/link";
import { AlertCircle, CalendarCheck, Lock } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { tenantLogin } from "../actions";

export const dynamic = "force-dynamic";

export default function ProfessionalLogin({
  searchParams,
}: {
  searchParams: { error?: string; no_tenant?: string };
}) {
  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-12">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <CalendarCheck className="h-6 w-6" />
          </span>
          <p className="mt-3 text-xs font-semibold uppercase tracking-widest text-primary">
            Turnia · Profesional
          </p>
          <h1 className="mt-1 text-2xl font-bold">Entrá a tu panel</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Gestioná tu agenda, turnos y fichas.
          </p>
        </div>

        <Card className="mt-6">
          <CardContent className="p-5">
            {searchParams.error && (
              <div className="mb-4 flex items-center gap-2 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                Email o contraseña incorrectos.
              </div>
            )}
            {searchParams.no_tenant && (
              <div className="mb-4 flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                <AlertCircle className="h-4 w-4 shrink-0" />
                Tu cuenta todavía no tiene un negocio asignado. Contactá a
                Turnia.
              </div>
            )}

            <form action={tenantLogin} className="grid gap-4">
              <div className="grid gap-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  required
                  placeholder="tu@email.com"
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="password">Contraseña</Label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  required
                  placeholder="••••••••"
                />
              </div>
              <Button type="submit" className="w-full">
                <Lock className="h-4 w-4" />
                Ingresar
              </Button>
            </form>
          </CardContent>
        </Card>

        <p className="mt-4 text-center text-xs text-muted-foreground">
          Demo: kine-demo@turnia.app · estetica-demo@turnia.app / demo1234
        </p>
        <div className="mt-6 text-center">
          <Link
            href="/"
            className="text-xs text-muted-foreground hover:underline"
          >
            ← Volver a Turnia
          </Link>
        </div>
      </div>
    </main>
  );
}
