import Link from "next/link";
import { AlertCircle, Lock, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { adminLogin } from "../actions";

export const dynamic = "force-dynamic";

export default function AdminLogin({
  searchParams,
}: {
  searchParams: { error?: string; denied?: string };
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-foreground/[0.02] px-6 py-12">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-foreground text-background">
            <ShieldCheck className="h-6 w-6" />
          </span>
          <p className="mt-3 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Turnia · Administración
          </p>
          <h1 className="mt-1 text-2xl font-bold">Panel interno</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Acceso exclusivo del equipo de Turnia.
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
            {searchParams.denied && (
              <div className="mb-4 flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                <AlertCircle className="h-4 w-4 shrink-0" />
                Esa cuenta no tiene permisos de administrador.
              </div>
            )}

            <form action={adminLogin} className="grid gap-4">
              <div className="grid gap-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  required
                  placeholder="admin@turnia.app"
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
          Demo: admin@turnia.app / demo1234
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
